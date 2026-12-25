'use strict';

const http = require('http');
const fs = require('fs');
const path = require('path');

// Load .dev.vars and .env if present
const rootDir = path.resolve(__dirname, '..');
try {
  const dotenv = require('dotenv');
  const devVarsPath = path.join(rootDir, '.dev.vars');
  if (fs.existsSync(devVarsPath)) {
    dotenv.config({ path: devVarsPath, override: false });
  }
  const envPath = path.join(rootDir, '.env');
  if (fs.existsSync(envPath)) {
    dotenv.config({ path: envPath, override: false });
  }
} catch (_) {
  // dotenv optional fallback
}

const PORT = Number(process.env.LOCAL_DB_PORT || 8790);
const HOST = '127.0.0.1';
const AUTH_TOKEN = process.env.TURSO_AUTH_TOKEN || 'local-dev-token';
const DB_PATH = path.join(rootDir, 'database', 'local.db');
const SCHEMA_PATH = path.join(rootDir, 'database', 'turso_schema.sql');

function normalizeArg(val) {
  if (val === undefined) return null;
  if (typeof val === 'boolean') return val ? 1 : 0;
  if (val === null) return null;
  if (typeof val === 'object' && !(val instanceof Uint8Array) && !Buffer.isBuffer(val)) {
    return JSON.stringify(val);
  }
  return val;
}

function splitSqlStatements(sqlText) {
  const statements = [];
  let current = '';
  let inSingle = false;
  let inDouble = false;
  let inLineComment = false;
  let inBlockComment = false;

  for (let i = 0; i < sqlText.length; i++) {
    const ch = sqlText[i];
    const next = sqlText[i + 1];

    if (inLineComment) {
      if (ch === '\n') inLineComment = false;
      continue;
    }
    if (inBlockComment) {
      if (ch === '*' && next === '/') {
        inBlockComment = false;
        i++;
      }
      continue;
    }
    if (!inSingle && !inDouble) {
      if (ch === '-' && next === '-') {
        inLineComment = true;
        i++;
        continue;
      }
      if (ch === '/' && next === '*') {
        inBlockComment = true;
        i++;
        continue;
      }
    }
    if (ch === "'" && !inDouble) {
      if (inSingle && next === "'") {
        current += "''";
        i++;
        continue;
      }
      inSingle = !inSingle;
      current += ch;
      continue;
    }
    if (ch === '"' && !inSingle) {
      inDouble = !inDouble;
      current += ch;
      continue;
    }
    if (ch === ';' && !inSingle && !inDouble) {
      const trimmed = current.trim();
      if (trimmed.length > 0) statements.push(trimmed);
      current = '';
      continue;
    }
    current += ch;
  }

  const tail = current.trim();
  if (tail.length > 0) statements.push(tail);
  return statements;
}

async function createDbExecutor() {
  fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });

  try {
    const { DatabaseSync } = require('node:sqlite');
    const sqlite = new DatabaseSync(DB_PATH);
    sqlite.exec('PRAGMA journal_mode = WAL;');
    sqlite.exec('PRAGMA foreign_keys = ON;');
    console.log(`[local-turso-bridge] Using node:sqlite on ${DB_PATH}`);

    return {
      engine: 'node:sqlite',
      execute: async (stmtOrObj) => {
        const sql = typeof stmtOrObj === 'string' ? stmtOrObj : stmtOrObj.sql;
        const rawArgs = typeof stmtOrObj === 'string' ? [] : (stmtOrObj.args || []);
        const args = rawArgs.map(normalizeArg);
        const isQuery = /^\s*(SELECT|PRAGMA|WITH|EXPLAIN)\b/i.test(sql) || /\bRETURNING\b/i.test(sql);

        const stmt = sqlite.prepare(sql);
        if (isQuery) {
          const rows = stmt.all(...args).map((r) => ({ ...r }));
          return { rows, rowsAffected: 0 };
        }
        const info = stmt.run(...args);
        return { rows: [], rowsAffected: Number(info.changes || 0) };
      },
      close: () => sqlite.close(),
    };
  } catch (err) {
    console.warn(`[local-turso-bridge] node:sqlite unavailable (${err.message}), falling back to @libsql/client`);
    const { createClient } = require('@libsql/client');
    const client = createClient({ url: `file:${DB_PATH.replace(/\\/g, '/')}` });
    return {
      engine: '@libsql/client',
      execute: async (stmtOrObj) => {
        const sql = typeof stmtOrObj === 'string' ? stmtOrObj : stmtOrObj.sql;
        const rawArgs = typeof stmtOrObj === 'string' ? [] : (stmtOrObj.args || []);
        const args = rawArgs.map(normalizeArg);
        const res = await client.execute({ sql, args });
        const rows = (res.rows || []).map((r) => ({ ...r }));
        return { rows, rowsAffected: Number(res.rowsAffected || 0) };
      },
      close: () => client.close(),
    };
  }
}

async function applySchema(exec) {
  if (!fs.existsSync(SCHEMA_PATH)) {
    throw new Error(`Schema file not found at ${SCHEMA_PATH}`);
  }
  const sqlText = fs.readFileSync(SCHEMA_PATH, 'utf8');
  const statements = splitSqlStatements(sqlText);
  let applied = 0;

  for (const sql of statements) {
    try {
      await exec.execute(sql);
      applied++;
    } catch (err) {
      const msg = String(err.message || err).toLowerCase();
      if (msg.includes('duplicate column') || msg.includes('already exists')) {
        continue;
      }
      console.error(`[local-turso-bridge] Schema statement failed: ${sql.slice(0, 120)}... -> ${err.message}`);
    }
  }
  console.log(`[local-turso-bridge] Schema synchronized (${applied}/${statements.length} statements applied).`);
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    const MAX_BODY = 10 * 1024 * 1024; // 10MB for rich notes/exports
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > MAX_BODY) {
        reject(new Error('Request body too large'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      try {
        const raw = Buffer.concat(chunks).toString('utf8');
        resolve(raw ? JSON.parse(raw) : {});
      } catch (e) {
        reject(new Error('Invalid JSON body'));
      }
    });
    req.on('error', reject);
  });
}

function sendJson(res, status, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(status, {
    'Content-Type': 'application/json',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
  });
  res.end(body);
}

async function start() {
  const db = await createDbExecutor();
  await applySchema(db);

  // Auto-seed if empty
  try {
    const countRes = await db.execute('SELECT COUNT(*) AS count FROM users');
    const userCount = Number(countRes.rows[0]?.count || 0);
    if (userCount === 0) {
      console.log('[local-turso-bridge] Empty database detected — invoking database/seed_local.js...');
      const { seedDatabase } = require(path.join(rootDir, 'database', 'seed_local.js'));
      await seedDatabase(db.execute);
      console.log('[local-turso-bridge] Seed complete.');
    } else {
      console.log(`[local-turso-bridge] Database already has ${userCount} users.`);
    }
  } catch (seedErr) {
    console.error('[local-turso-bridge] Auto-seed error:', seedErr);
  }

  const server = http.createServer(async (req, res) => {
    const urlPath = (req.url || '/').split('?')[0];

    if (req.method === 'OPTIONS') {
      res.writeHead(204, {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type, Authorization',
      });
      res.end();
      return;
    }

    if (urlPath === '/health' && req.method === 'GET') {
      sendJson(res, 200, { ok: true, engine: db.engine, dbPath: DB_PATH });
      return;
    }

    if (urlPath === '/execute' && req.method === 'POST') {
      const authHeader = req.headers['authorization'] || '';
      const expected = `Bearer ${AUTH_TOKEN}`;
      if (authHeader !== expected) {
        sendJson(res, 401, { success: false, error: 'Unauthorized bridge token' });
        return;
      }

      try {
        const body = await readJsonBody(req);

        if (Array.isArray(body.statements)) {
          const results = [];
          for (const stmt of body.statements) {
            const out = await db.execute({ sql: stmt.sql, args: stmt.args || [] });
            results.push(out);
          }
          sendJson(res, 200, {
            success: true,
            results,
            rows: results[results.length - 1]?.rows || [],
            rowsAffected: results.reduce((sum, r) => sum + (r.rowsAffected || 0), 0),
          });
          return;
        }

        if (!body.sql || typeof body.sql !== 'string') {
          sendJson(res, 400, { success: false, error: 'Missing sql field' });
          return;
        }

        const out = await db.execute({ sql: body.sql, args: body.args || [] });
        sendJson(res, 200, {
          success: true,
          rows: out.rows,
          rowsAffected: out.rowsAffected,
        });
        return;
      } catch (err) {
        sendJson(res, 500, { success: false, error: err.message || String(err) });
        return;
      }
    }

    sendJson(res, 404, { success: false, error: 'Not Found' });
  });

  server.listen(PORT, HOST, () => {
    console.log(`[local-turso-bridge] Listening on http://${HOST}:${PORT}`);
  });

  const shutdown = () => {
    console.log('\n[local-turso-bridge] Shutting down...');
    server.close(() => {
      try { db.close(); } catch (_) {}
      process.exit(0);
    });
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

start().catch((err) => {
  console.error('[local-turso-bridge] Fatal startup error:', err);
  process.exit(1);
});
