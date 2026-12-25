import { createClient } from "@libsql/client/web";
import type { Env } from "./index";

export interface DbExecuteResult {
  rows: any[];
  rowsAffected: number;
}

export interface DbAdapter {
  execute: (stmt: string | { sql: string; args?: any[] }) => Promise<DbExecuteResult>;
}

function normalizeArgs(args: any[] = []): any[] {
  return args.map((v) => {
    if (v === undefined) return null;
    if (typeof v === "boolean") return v ? 1 : 0;
    return v;
  });
}

/**
 * Dual-mode Turso/SQLite client:
 * - If TURSO_DATABASE_URL points to local bridge (http://127.0.0.1 or http://localhost),
 *   uses fetch() POST /execute matching the @libsql/client execute() contract.
 * - Otherwise uses @libsql/client/web for production Turso Edge DB.
 */
export function getDbClient(env: Env): DbAdapter | null {
  const url = env.TURSO_DATABASE_URL?.trim();
  const authToken = env.TURSO_AUTH_TOKEN?.trim() || "local-dev-token";

  if (!url) return null;

  if (url.startsWith("http://127.0.0.1") || url.startsWith("http://localhost")) {
    const endpoint = url.replace(/\/+$/, "") + "/execute";
    return {
      async execute(stmtOrObj: string | { sql: string; args?: any[] }): Promise<DbExecuteResult> {
        const sql = typeof stmtOrObj === "string" ? stmtOrObj : stmtOrObj.sql;
        const args = typeof stmtOrObj === "string" ? [] : normalizeArgs(stmtOrObj.args || []);

        const res = await fetch(endpoint, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${authToken}`,
          },
          body: JSON.stringify({ sql, args }),
        });

        const data: any = await res.json().catch(() => ({}));
        if (!res.ok || data.success === false) {
          throw new Error(data.error || `Local DB bridge error (${res.status})`);
        }
        return {
          rows: Array.isArray(data.rows) ? data.rows : [],
          rowsAffected: Number(data.rowsAffected || 0),
        };
      },
    };
  }

  if (!env.TURSO_AUTH_TOKEN) return null;

  return createClient({
    url,
    authToken: env.TURSO_AUTH_TOKEN,
  }) as unknown as DbAdapter;
}
