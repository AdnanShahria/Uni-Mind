import { createClient } from "@libsql/client/web";
import type { Env } from "./index";

export interface DbExecuteResult {
  rows: any[];
  rowsAffected: number;
}

export interface DbAdapter {
  execute: (stmt: string | { sql: string; args?: any[] }) => Promise<DbExecuteResult>;
  batch: (stmts: (string | { sql: string; args?: any[] })[]) => Promise<DbExecuteResult[]>;
}

const ensuredByUrl = new Map<string, Promise<boolean>>();

const SCHEMA_TABLES_SQL: string[] = [
  `CREATE TABLE IF NOT EXISTS metadata_requests (
    id TEXT PRIMARY KEY,
    requester_email TEXT NOT NULL,
    request_type TEXT NOT NULL,
    action_type TEXT NOT NULL,
    old_value TEXT,
    new_value TEXT NOT NULL,
    status TEXT DEFAULT 'pending' NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS exam_papers (
    id TEXT PRIMARY KEY,
    user_id TEXT REFERENCES users(id) ON DELETE CASCADE NOT NULL,
    course_code TEXT NOT NULL,
    title TEXT NOT NULL,
    institution TEXT,
    year TEXT,
    semester TEXT,
    raw_text TEXT,
    analysis_json TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS quiz_attempts (
    id TEXT PRIMARY KEY,
    user_id TEXT REFERENCES users(id) ON DELETE CASCADE NOT NULL,
    course_code TEXT NOT NULL,
    topic TEXT,
    score INTEGER NOT NULL,
    total_questions INTEGER NOT NULL,
    weak_topics_json TEXT DEFAULT '[]',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS study_sessions (
    id TEXT PRIMARY KEY,
    user_id TEXT REFERENCES users(id) ON DELETE CASCADE NOT NULL,
    task_id TEXT REFERENCES tasks(id) ON DELETE SET NULL,
    room_name TEXT,
    duration_minutes INTEGER DEFAULT 25 NOT NULL,
    completed BOOLEAN DEFAULT 1,
    xp_earned INTEGER DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS moderation_reports (
    id TEXT PRIMARY KEY,
    reporter_id TEXT REFERENCES users(id) ON DELETE SET NULL,
    target_type TEXT NOT NULL,
    target_id TEXT NOT NULL,
    target_preview TEXT,
    reason TEXT NOT NULL,
    status TEXT DEFAULT 'pending' NOT NULL,
    resolved_by TEXT REFERENCES users(id) ON DELETE SET NULL,
    resolution_note TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP NOT NULL,
    resolved_at DATETIME
  )`,
  `CREATE TABLE IF NOT EXISTS system_announcements (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    message TEXT NOT NULL,
    severity TEXT DEFAULT 'info' NOT NULL,
    target_institution TEXT,
    is_active BOOLEAN DEFAULT 1,
    created_by TEXT REFERENCES users(id) ON DELETE SET NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS admin_audit_logs (
    id TEXT PRIMARY KEY,
    admin_id TEXT REFERENCES users(id) ON DELETE SET NULL,
    admin_email TEXT,
    action TEXT NOT NULL,
    target_type TEXT,
    target_id TEXT,
    details TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS flashcards (
    id TEXT PRIMARY KEY,
    note_id TEXT REFERENCES notes(id) ON DELETE CASCADE NOT NULL,
    user_id TEXT REFERENCES users(id) ON DELETE CASCADE NOT NULL,
    question TEXT NOT NULL,
    answer TEXT NOT NULL,
    status TEXT DEFAULT 'new' NOT NULL,
    last_reviewed_at DATETIME,
    ease_factor REAL DEFAULT 2.5,
    interval_days INTEGER DEFAULT 1,
    repetitions INTEGER DEFAULT 0,
    next_review_at DATETIME,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS notifications (
    id TEXT PRIMARY KEY,
    user_id TEXT REFERENCES users(id) ON DELETE CASCADE NOT NULL,
    type TEXT NOT NULL,
    title TEXT NOT NULL,
    content TEXT,
    is_read BOOLEAN DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS ai_conversations (
    id TEXT PRIMARY KEY,
    user_id TEXT REFERENCES users(id) ON DELETE CASCADE NOT NULL,
    title TEXT DEFAULT 'New Conversation',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS ai_messages (
    id TEXT PRIMARY KEY,
    conversation_id TEXT REFERENCES ai_conversations(id) ON DELETE CASCADE NOT NULL,
    role TEXT NOT NULL,
    content TEXT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS ai_prompts (
    id TEXT PRIMARY KEY,
    icon TEXT,
    label TEXT NOT NULL,
    prompt TEXT NOT NULL,
    color TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS ai_suggestions (
    id TEXT PRIMARY KEY,
    user_id TEXT REFERENCES users(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    reason TEXT,
    icon TEXT,
    action TEXT,
    path TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS weekly_goals (
    id TEXT PRIMARY KEY,
    user_id TEXT REFERENCES users(id) ON DELETE CASCADE,
    long_term_goal_id TEXT,
    goal TEXT NOT NULL,
    progress INTEGER DEFAULT 0,
    target_segments INTEGER DEFAULT 4,
    completed_segments INTEGER DEFAULT 0,
    color TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS long_term_goals (
    id TEXT PRIMARY KEY,
    user_id TEXT REFERENCES users(id) ON DELETE CASCADE,
    goal TEXT NOT NULL,
    progress INTEGER DEFAULT 0,
    color TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS connections (
    id TEXT PRIMARY KEY,
    user_id TEXT REFERENCES users(id) ON DELETE CASCADE NOT NULL,
    friend_id TEXT REFERENCES users(id) ON DELETE CASCADE NOT NULL,
    status TEXT DEFAULT 'pending' NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP NOT NULL,
    UNIQUE(user_id, friend_id)
  )`,
  `CREATE TABLE IF NOT EXISTS conversations (
    id TEXT PRIMARY KEY,
    type TEXT DEFAULT 'direct' NOT NULL,
    name TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS conversation_members (
    conversation_id TEXT REFERENCES conversations(id) ON DELETE CASCADE,
    user_id TEXT REFERENCES users(id) ON DELETE CASCADE,
    joined_at DATETIME DEFAULT CURRENT_TIMESTAMP NOT NULL,
    PRIMARY KEY (conversation_id, user_id)
  )`,
  `CREATE TABLE IF NOT EXISTS messages (
    id TEXT PRIMARY KEY,
    conversation_id TEXT REFERENCES conversations(id) ON DELETE CASCADE NOT NULL,
    sender_id TEXT REFERENCES users(id) ON DELETE CASCADE NOT NULL,
    content TEXT NOT NULL,
    metadata TEXT,
    is_read BOOLEAN DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS events (
    id TEXT PRIMARY KEY,
    user_id TEXT REFERENCES users(id) ON DELETE CASCADE NOT NULL,
    community_id TEXT REFERENCES communities(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    description TEXT,
    location TEXT,
    event_type TEXT DEFAULT 'general',
    attendees_count INTEGER DEFAULT 0,
    image_url TEXT,
    start_time DATETIME NOT NULL,
    end_time DATETIME NOT NULL,
    color TEXT DEFAULT 'blue',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS research_papers (
    id TEXT PRIMARY KEY,
    user_id TEXT REFERENCES users(id) ON DELETE CASCADE NOT NULL,
    title TEXT NOT NULL,
    authors TEXT,
    abstract TEXT,
    journal TEXT,
    year TEXT,
    citations INTEGER DEFAULT 0,
    url TEXT,
    status TEXT DEFAULT 'to_read' NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS research_collaborators (
    id TEXT PRIMARY KEY,
    user_id TEXT REFERENCES users(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    role TEXT NOT NULL,
    avatar TEXT,
    color TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS user_preferences (
    user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    theme TEXT DEFAULT 'dark',
    font_size TEXT DEFAULT 'medium',
    accent_color TEXT DEFAULT 'blue',
    push_notifs BOOLEAN DEFAULT 1,
    email_notifs BOOLEAN DEFAULT 1,
    notif_sound BOOLEAN DEFAULT 1,
    notif_likes BOOLEAN DEFAULT 1,
    notif_comments BOOLEAN DEFAULT 1,
    notif_messages BOOLEAN DEFAULT 1,
    notif_community BOOLEAN DEFAULT 1,
    quiet_hours_start TEXT DEFAULT '22:00',
    quiet_hours_end TEXT DEFAULT '08:00',
    language TEXT DEFAULT 'en-US',
    timezone TEXT DEFAULT 'UTC',
    date_format TEXT DEFAULT 'MM/DD/YYYY',
    number_format TEXT DEFAULT 'en-US',
    reduce_motion BOOLEAN DEFAULT 0,
    high_contrast BOOLEAN DEFAULT 0,
    screen_reader_hints BOOLEAN DEFAULT 0,
    compact_mode BOOLEAN DEFAULT 0,
    sidebar_collapsed BOOLEAN DEFAULT 0,
    profile_visibility TEXT DEFAULT 'public',
    show_online_status BOOLEAN DEFAULT 1,
    allow_dms TEXT DEFAULT 'everyone',
    search_indexing BOOLEAN DEFAULT 1,
    data_sharing_research BOOLEAN DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS api_keys (
    id TEXT PRIMARY KEY,
    user_id TEXT REFERENCES users(id) ON DELETE CASCADE NOT NULL,
    name TEXT NOT NULL,
    key_value TEXT NOT NULL UNIQUE,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP NOT NULL
  )`,
];

const SCHEMA_ALTERS_SQL: string[] = [
  // users
  "ALTER TABLE users ADD COLUMN knowledge_score INTEGER DEFAULT 0",
  "ALTER TABLE users ADD COLUMN study_streak INTEGER DEFAULT 0",
  "ALTER TABLE users ADD COLUMN badges TEXT DEFAULT '[]'",
  "ALTER TABLE users ADD COLUMN status TEXT DEFAULT 'active'",
  "ALTER TABLE users ADD COLUMN verified_educator BOOLEAN DEFAULT 0",
  // notes
  "ALTER TABLE notes ADD COLUMN community_id TEXT",
  "ALTER TABLE notes ADD COLUMN ai_summary TEXT",
  "ALTER TABLE notes ADD COLUMN quality_score INTEGER DEFAULT 0",
  "ALTER TABLE notes ADD COLUMN is_verified BOOLEAN DEFAULT 0",
  // folders
  "ALTER TABLE folders ADD COLUMN community_id TEXT",
  // flashcards
  "ALTER TABLE flashcards ADD COLUMN last_reviewed_at DATETIME",
  "ALTER TABLE flashcards ADD COLUMN ease_factor REAL DEFAULT 2.5",
  "ALTER TABLE flashcards ADD COLUMN interval_days INTEGER DEFAULT 1",
  "ALTER TABLE flashcards ADD COLUMN repetitions INTEGER DEFAULT 0",
  "ALTER TABLE flashcards ADD COLUMN next_review_at DATETIME",
  // tasks
  "ALTER TABLE tasks ADD COLUMN weekly_goal_id TEXT",
  "ALTER TABLE tasks ADD COLUMN long_term_goal_id TEXT",
  "ALTER TABLE tasks ADD COLUMN estimated_hours REAL DEFAULT 0",
  // weekly_goals
  "ALTER TABLE weekly_goals ADD COLUMN long_term_goal_id TEXT",
  "ALTER TABLE weekly_goals ADD COLUMN target_segments INTEGER DEFAULT 4",
  "ALTER TABLE weekly_goals ADD COLUMN completed_segments INTEGER DEFAULT 0",
  // communities
  "ALTER TABLE communities ADD COLUMN uni_name TEXT",
  "ALTER TABLE communities ADD COLUMN sessions TEXT",
  "ALTER TABLE communities ADD COLUMN logo_url TEXT",
  "ALTER TABLE communities ADD COLUMN is_verified BOOLEAN DEFAULT 0",
  // research_papers
  "ALTER TABLE research_papers ADD COLUMN journal TEXT",
  "ALTER TABLE research_papers ADD COLUMN year TEXT",
  "ALTER TABLE research_papers ADD COLUMN citations INTEGER DEFAULT 0",
  // messages
  "ALTER TABLE messages ADD COLUMN metadata TEXT",
  // events
  "ALTER TABLE events ADD COLUMN community_id TEXT",
  "ALTER TABLE events ADD COLUMN description TEXT",
  "ALTER TABLE events ADD COLUMN location TEXT",
  "ALTER TABLE events ADD COLUMN event_type TEXT DEFAULT 'general'",
  "ALTER TABLE events ADD COLUMN attendees_count INTEGER DEFAULT 0",
  "ALTER TABLE events ADD COLUMN image_url TEXT",
  // posts
  "ALTER TABLE posts ADD COLUMN linked_event_id TEXT",
  "ALTER TABLE posts ADD COLUMN linked_resource_id TEXT",
];

const SCHEMA_INDEXES_SQL: string[] = [
  "CREATE INDEX IF NOT EXISTS idx_metadata_requests_status ON metadata_requests(status)",
  "CREATE INDEX IF NOT EXISTS idx_metadata_requests_type ON metadata_requests(request_type)",
  "CREATE INDEX IF NOT EXISTS idx_exam_papers_user ON exam_papers(user_id)",
  "CREATE INDEX IF NOT EXISTS idx_exam_papers_course ON exam_papers(course_code)",
  "CREATE INDEX IF NOT EXISTS idx_quiz_attempts_user ON quiz_attempts(user_id)",
  "CREATE INDEX IF NOT EXISTS idx_quiz_attempts_course ON quiz_attempts(course_code)",
  "CREATE INDEX IF NOT EXISTS idx_quiz_attempts_created ON quiz_attempts(created_at DESC)",
  "CREATE INDEX IF NOT EXISTS idx_study_sessions_user ON study_sessions(user_id)",
  "CREATE INDEX IF NOT EXISTS idx_study_sessions_created ON study_sessions(created_at DESC)",
  "CREATE INDEX IF NOT EXISTS idx_moderation_reports_status ON moderation_reports(status)",
  "CREATE INDEX IF NOT EXISTS idx_moderation_reports_target ON moderation_reports(target_type, target_id)",
  "CREATE INDEX IF NOT EXISTS idx_system_announcements_active ON system_announcements(is_active, created_at DESC)",
  "CREATE INDEX IF NOT EXISTS idx_admin_audit_logs_created ON admin_audit_logs(created_at DESC)",
  "CREATE INDEX IF NOT EXISTS idx_admin_audit_logs_admin ON admin_audit_logs(admin_id)",
  "CREATE INDEX IF NOT EXISTS idx_flashcards_note ON flashcards(note_id)",
  "CREATE INDEX IF NOT EXISTS idx_flashcards_user ON flashcards(user_id)",
  "CREATE INDEX IF NOT EXISTS idx_flashcards_next_review ON flashcards(next_review_at)",
  "CREATE INDEX IF NOT EXISTS idx_notifications_user ON notifications(user_id)",
  "CREATE INDEX IF NOT EXISTS idx_ai_conversations_user ON ai_conversations(user_id)",
  "CREATE INDEX IF NOT EXISTS idx_ai_messages_conv ON ai_messages(conversation_id)",
  "CREATE INDEX IF NOT EXISTS idx_ai_suggestions_user ON ai_suggestions(user_id)",
  "CREATE INDEX IF NOT EXISTS idx_weekly_goals_user ON weekly_goals(user_id)",
  "CREATE INDEX IF NOT EXISTS idx_long_term_goals_user ON long_term_goals(user_id)",
  "CREATE INDEX IF NOT EXISTS idx_connections_user ON connections(user_id)",
  "CREATE INDEX IF NOT EXISTS idx_connections_friend ON connections(friend_id)",
  "CREATE INDEX IF NOT EXISTS idx_messages_conversation ON messages(conversation_id)",
  "CREATE INDEX IF NOT EXISTS idx_messages_sender ON messages(sender_id)",
  "CREATE INDEX IF NOT EXISTS idx_events_user ON events(user_id)",
  "CREATE INDEX IF NOT EXISTS idx_events_community ON events(community_id)",
  "CREATE INDEX IF NOT EXISTS idx_research_papers_user ON research_papers(user_id)",
  "CREATE INDEX IF NOT EXISTS idx_api_keys_user ON api_keys(user_id)",
];

/**
 * Isolate-cached idempotent schema self-healing migration.
 * Uses db.batch() + sqlite_master DDL inspection so total Cloudflare Workers
 * subrequests stay <= 4 (well under the 50 subrequest limit).
 */
export async function ensureSchemaReady(db: DbAdapter | null, dbUrl?: string): Promise<boolean> {
  if (!db) return false;
  const cacheKey = dbUrl?.trim() || "default";
  const existing = ensuredByUrl.get(cacheKey);
  if (existing) return existing;

  const promise = (async (): Promise<boolean> => {
    try {
      // 1. Create all v2/optional tables in ONE batched subrequest
      await db.batch(SCHEMA_TABLES_SQL);

      // 2. Inspect existing table schemas in ONE SELECT subrequest and queue only missing columns
      const schemaRes = await db.execute(
        "SELECT name, sql FROM sqlite_master WHERE type = 'table' AND sql IS NOT NULL"
      );
      const tableDdlMap = new Map<string, string>();
      for (const row of schemaRes.rows || []) {
        if (row?.name && row?.sql) {
          tableDdlMap.set(String(row.name).toLowerCase(), String(row.sql).toLowerCase());
        }
      }

      const missingAlters: string[] = [];
      for (const sql of SCHEMA_ALTERS_SQL) {
        const match = sql.match(/ALTER\s+TABLE\s+(\w+)\s+ADD\s+COLUMN\s+(\w+)/i);
        if (!match) continue;
        const tableName = match[1].toLowerCase();
        const colName = match[2].toLowerCase();
        const ddl = tableDdlMap.get(tableName);
        if (!ddl) continue; // base table doesn't exist yet
        const colRegex = new RegExp(`(?:^|[,(\\s\`"\\[])${colName}(?:[\\s\`"\\]])`, "i");
        if (!colRegex.test(ddl)) {
          missingAlters.push(sql);
        }
      }

      if (missingAlters.length > 0) {
        try {
          await db.batch(missingAlters);
        } catch {
          // Safe individual fallback if one alter encounters a dialect/duplicate quirk
          for (const sql of missingAlters) {
            try {
              await db.execute(sql);
            } catch (err: any) {
              const msg = String(err?.message || err || "");
              if (!/duplicate column|already exists|no such table/i.test(msg)) {
                console.warn(`[ensureSchemaReady] Alter warning (${msg}): ${sql}`);
              }
            }
          }
        }
      }

      // 3. Create all indexes in ONE batched subrequest
      try {
        await db.batch(SCHEMA_INDEXES_SQL);
      } catch (err: any) {
        console.warn("[ensureSchemaReady] Index batch warning:", err?.message || err);
      }

      return true;
    } catch (err) {
      ensuredByUrl.delete(cacheKey);
      throw err;
    }
  })();

  ensuredByUrl.set(cacheKey, promise);
  return promise;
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
      async batch(stmts: (string | { sql: string; args?: any[] })[]): Promise<DbExecuteResult[]> {
        if (!stmts.length) return [];
        const statements = stmts.map((s) =>
          typeof s === "string"
            ? { sql: s, args: [] }
            : { sql: s.sql, args: normalizeArgs(s.args || []) }
        );
        const res = await fetch(endpoint, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${authToken}`,
          },
          body: JSON.stringify({ statements }),
        });
        const data: any = await res.json().catch(() => ({}));
        if (!res.ok || data.success === false) {
          throw new Error(data.error || `Local DB bridge batch error (${res.status})`);
        }
        return Array.isArray(data.results)
          ? data.results.map((r: any) => ({
              rows: Array.isArray(r.rows) ? r.rows : [],
              rowsAffected: Number(r.rowsAffected || 0),
            }))
          : [];
      },
    };
  }

  if (!env.TURSO_AUTH_TOKEN) return null;

  const client = createClient({
    url,
    authToken: env.TURSO_AUTH_TOKEN,
  });

  return {
    async execute(stmtOrObj: string | { sql: string; args?: any[] }): Promise<DbExecuteResult> {
      const stmt = typeof stmtOrObj === "string"
        ? stmtOrObj
        : { sql: stmtOrObj.sql, args: normalizeArgs(stmtOrObj.args || []) };
      const res = await client.execute(stmt as any);
      return {
        rows: (res.rows || []).map((r: any) => ({ ...r })),
        rowsAffected: Number(res.rowsAffected || 0),
      };
    },
    async batch(stmts: (string | { sql: string; args?: any[] })[]): Promise<DbExecuteResult[]> {
      if (!stmts.length) return [];
      const normalized = stmts.map((s) =>
        typeof s === "string"
          ? s
          : { sql: s.sql, args: normalizeArgs(s.args || []) }
      );
      const results = await client.batch(normalized as any, "deferred");
      return results.map((res: any) => ({
        rows: (res.rows || []).map((r: any) => ({ ...r })),
        rowsAffected: Number(res.rowsAffected || 0),
      }));
    },
  };
}
