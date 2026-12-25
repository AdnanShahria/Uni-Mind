import { getJwtSecret, verifyToken, jsonResponse, corsHeaders } from '../utils';
import type { Env } from '../index';

const ALLOWED_TABLES = new Set([
  'users',
  'communities',
  'community_members',
  'posts',
  'post_comments',
  'post_likes',
  'post_shares',
  'folders',
  'notes',
  'tasks',
  'connections',
  'conversations',
  'conversation_members',
  'messages',
  'events',
  'research_papers',
  'research_collaborators',
  'user_preferences',
  'api_keys',
  'weekly_goals',
  'long_term_goals',
  'ai_conversations',
  'ai_messages',
  'ai_prompts',
  'ai_suggestions',
  'flashcards',
  'notifications',
  'metadata_requests',
  'exam_papers',
  'quiz_attempts',
  'study_sessions',
  'moderation_reports',
  'system_announcements',
  'admin_audit_logs',
]);

const PUBLIC_READ_TABLES = new Set([
  'post_likes',
  'post_comments',
  'post_shares',
  'ai_prompts',
  'ai_suggestions',
  'users',
  'communities',
  'system_announcements',
]);

const ADMIN_ONLY_READ_TABLES = new Set(['admin_audit_logs', 'metadata_requests', 'moderation_reports']);
const ADMIN_ONLY_WRITE_TABLES = new Set(['admin_audit_logs', 'system_announcements', 'metadata_requests']);

const FORBIDDEN_USER_UPDATE_COLS = new Set([
  'id',
  'role',
  'password_hash',
  'email',
  'status',
  'verified_educator',
  'knowledge_score',
]);

const SAFE_USER_SELECT_COLS = [
  'id',
  'name',
  'institution',
  'major',
  'role',
  'session',
  'district',
  'country',
  'bio',
  'graduations',
  'relationship_status',
  'avatar_url',
  'cover_url',
  'website_url',
  'social_links',
  'skills',
  'interests',
  'followers_count',
  'following_count',
  'knowledge_score',
  'study_streak',
  'badges',
  'status',
  'verified_educator',
  'created_at',
  'updated_at',
].join(', ');

async function isAdminUser(db: any, userId: string): Promise<boolean> {
  if (!db || !userId) return false;
  try {
    const res = await db.execute({
      sql: "SELECT role, status FROM users WHERE id = ?",
      args: [userId],
    });
    const row = res.rows?.[0];
    return !!row && String(row.role || '').toLowerCase() === 'admin' && String(row.status || 'active') !== 'suspended';
  } catch {
    return false;
  }
}

export async function handleDynamicRoute(url: URL, request: Request, db: any, env: Env): Promise<Response | null> {
  const pathParts = url.pathname.split('/');
  if (!(pathParts.length === 4 && pathParts[1] === 'api' && pathParts[2] === 'dynamic')) {
    return null;
  }

  const table = pathParts[3];
  if (!/^[a-zA-Z0-9_]+$/.test(table) || !ALLOWED_TABLES.has(table)) {
    return jsonResponse({ error: `Table '${table}' is not accessible` }, 403);
  }

  let jwtSecret: string;
  try {
    jwtSecret = getJwtSecret(env);
  } catch (err: any) {
    return jsonResponse({ error: err.message }, 500);
  }

  const payload = await verifyToken(request, jwtSecret);
  const isPublicRead = request.method === 'GET' && PUBLIC_READ_TABLES.has(table);

  if (!payload && !isPublicRead) {
    return jsonResponse({ error: "Unauthorized" }, 401);
  }

  const userId = payload?.userId ? String(payload.userId) : '';

  try {
    // ── ADMIN TABLE GUARDS ──────────────────────────────────────────────────
    if (request.method === 'GET' && ADMIN_ONLY_READ_TABLES.has(table)) {
      if (!(await isAdminUser(db, userId))) {
        return jsonResponse({ error: "Admin access required" }, 403);
      }
    }

    if (request.method !== 'GET' && ADMIN_ONLY_WRITE_TABLES.has(table)) {
      if (!(await isAdminUser(db, userId))) {
        return jsonResponse({ error: "Admin access required" }, 403);
      }
    }

    if (table === 'users' && (request.method === 'POST' || request.method === 'DELETE')) {
      return jsonResponse({ error: "Use /auth/register for user creation" }, 403);
    }

    // ── GET ─────────────────────────────────────────────────────────────────
    if (request.method === "GET") {
      const urlObj = new URL(request.url);
      let sql = table === 'users'
        ? `SELECT ${SAFE_USER_SELECT_COLS} FROM users`
        : `SELECT * FROM ${table}`;

      const isSingleNote = table === 'notes' && !!(
        urlObj.searchParams.get("eq_id") || urlObj.searchParams.get("eqColumn") === "id"
      );

      const args: any[] = [];
      const whereClauses: string[] = [];

      // RLS for GET
      if (table === 'system_announcements' && !(userId && await isAdminUser(db, userId))) {
        whereClauses.push(`is_active = 1`);
      } else if (payload) {
        if (table === 'notes') {
          whereClauses.push(`(author_id = ? OR community_id IS NOT NULL OR visibility = 'public')`);
          args.push(userId);
        } else if (table === 'folders') {
          whereClauses.push(`(user_id = ? OR community_id IS NOT NULL)`);
          args.push(userId);
        } else if ([
          'tasks', 'weekly_goals', 'long_term_goals', 'user_preferences',
          'flashcards', 'notifications', 'api_keys', 'research_papers',
          'research_collaborators', 'ai_suggestions', 'ai_conversations',
          'exam_papers', 'quiz_attempts', 'study_sessions',
        ].includes(table)) {
          whereClauses.push(`user_id = ?`);
          args.push(userId);
        } else if (table === 'connections') {
          whereClauses.push(`(user_id = ? OR friend_id = ?)`);
          args.push(userId, userId);
        } else if (table === 'conversations') {
          whereClauses.push(`id IN (SELECT conversation_id FROM conversation_members WHERE user_id = ?)`);
          args.push(userId);
        } else if (table === 'messages') {
          whereClauses.push(`conversation_id IN (SELECT conversation_id FROM conversation_members WHERE user_id = ?)`);
          args.push(userId);
        } else if (table === 'ai_messages') {
          whereClauses.push(`conversation_id IN (SELECT id FROM ai_conversations WHERE user_id = ?)`);
          args.push(userId);
        }
      }

      // Backward compatibility eqColumn/eqValue
      const eqColumn = urlObj.searchParams.get("eqColumn");
      const eqValue = urlObj.searchParams.get("eqValue");
      if (eqColumn && eqValue !== null && /^[a-zA-Z0-9_]+$/.test(eqColumn) && eqColumn !== 'password_hash') {
        if (eqValue === 'null') {
          whereClauses.push(`${eqColumn} IS NULL`);
        } else {
          whereClauses.push(`${eqColumn} = ?`);
          args.push(eqValue);
        }
      }

      // Dynamic filters
      urlObj.searchParams.forEach((val, key) => {
        if (key.startsWith('eq_')) {
          const col = key.slice(3);
          if (/^[a-zA-Z0-9_]+$/.test(col) && col !== 'password_hash') {
            if (val === 'null') whereClauses.push(`${col} IS NULL`);
            else { whereClauses.push(`${col} = ?`); args.push(val); }
          }
        } else if (key.startsWith('neq_')) {
          const col = key.slice(4);
          if (/^[a-zA-Z0-9_]+$/.test(col) && col !== 'password_hash') {
            if (val === 'null') whereClauses.push(`${col} IS NOT NULL`);
            else { whereClauses.push(`${col} != ?`); args.push(val); }
          }
        } else if (key.startsWith('ilike_')) {
          const col = key.slice(6);
          if (/^[a-zA-Z0-9_]+$/.test(col) && col !== 'password_hash') {
            whereClauses.push(`${col} LIKE ?`);
            args.push(`%${val}%`);
          }
        }
      });

      if (whereClauses.length > 0) {
        sql += ` WHERE ` + whereClauses.join(' AND ');
      }

      const orderCol = urlObj.searchParams.get("order");
      const orderDir = urlObj.searchParams.get("dir") === 'asc' ? 'ASC' : 'DESC';
      if (orderCol && /^[a-zA-Z0-9_]+$/.test(orderCol) && orderCol !== 'password_hash') {
        sql += ` ORDER BY ${orderCol} ${orderDir}`;
      }

      const limitCount = urlObj.searchParams.get("limit");
      if (limitCount && !isNaN(Number(limitCount))) {
        const clamped = Math.max(1, Math.min(500, Number(limitCount)));
        sql += ` LIMIT ?`;
        args.push(clamped);
      }

      if (!db) {
        return jsonResponse({ success: true, data: [] });
      }

      const res = await db.execute({ sql, args });
      if (table === 'notes' && !isSingleNote) {
        res.rows.forEach((row: any) => { delete row.file_url; });
      }
      if (table === 'users') {
        res.rows.forEach((row: any) => { delete row.password_hash; });
      }
      return jsonResponse({ success: true, data: res.rows });
    }

    // ── PUT (Partial Update) ────────────────────────────────────────────────
    if (request.method === "PUT") {
      const body: any = await request.json();

      // Special Case 1: composite PK update for community_members
      if (table === 'community_members') {
        const communityId = body.community_id || url.searchParams.get('eq_community_id');
        const targetUserId = body.user_id || url.searchParams.get('eq_user_id');
        const newRole = String(body.role || '').trim().toLowerCase();
        const roleMap: Record<string, number> = {
          member: 1,
          elder: 2,
          moderator: 3,
          admin: 4,
          owner: 5,
        };
        const requestedLevel = Number(body.role_level ?? roleMap[newRole] ?? 0);

        if (!communityId || !targetUserId || !roleMap[newRole]) {
          return jsonResponse({ error: "Invalid community_members update payload" }, 400);
        }
        if (newRole === 'owner' || requestedLevel >= 5) {
          return jsonResponse({ error: "Cannot assign owner role via dynamic API" }, 403);
        }
        if (!db) return jsonResponse({ error: "Database unavailable" }, 503);

        const [actorRes, targetRes] = await Promise.all([
          db.execute({
            sql: "SELECT role_level FROM community_members WHERE community_id = ? AND user_id = ?",
            args: [communityId, userId],
          }),
          db.execute({
            sql: "SELECT role_level FROM community_members WHERE community_id = ? AND user_id = ?",
            args: [communityId, targetUserId],
          }),
        ]);
        const actorLevel = Number(actorRes.rows[0]?.role_level || 0);
        const targetCurrentLevel = Number(targetRes.rows[0]?.role_level || 0);

        if (actorLevel <= targetCurrentLevel || actorLevel <= requestedLevel) {
          return jsonResponse({ error: "Insufficient community role hierarchy level" }, 403);
        }

        const effectiveLevel = roleMap[newRole];
        await db.execute({
          sql: "UPDATE community_members SET role = ?, role_level = ? WHERE community_id = ? AND user_id = ?",
          args: [newRole, effectiveLevel, communityId, targetUserId],
        });
        return jsonResponse({
          success: true,
          data: { community_id: communityId, user_id: targetUserId, role: newRole, role_level: effectiveLevel },
        });
      }

      // Special Case 2: notifications bulk update without id (when user_id targeted)
      if (table === 'notifications' && !body.id) {
        const targetUser = body.user_id || url.searchParams.get('eq_user_id');
        if (targetUser && targetUser !== userId) {
          return jsonResponse({ error: "Forbidden" }, 403);
        }
        const updateKeys = Object.keys(body).filter((k) => k !== 'user_id' && /^[a-zA-Z0-9_]+$/.test(k));
        if (updateKeys.length === 0) return jsonResponse({ success: true, data: body });
        const setClause = updateKeys.map((k) => `${k} = ?`).join(', ');
        const args = updateKeys.map((k) => body[k]);
        args.push(userId);
        if (db) {
          await db.execute({
            sql: `UPDATE notifications SET ${setClause} WHERE user_id = ?`,
            args,
          });
        }
        return jsonResponse({ success: true, data: { ...body, user_id: userId } });
      }

      // Special Case 3: messages PUT for conversation members
      if (table === 'messages') {
        const msgId = body.id || url.searchParams.get('eq_id') || url.searchParams.get('eqValue');
        if (!msgId) {
          return jsonResponse({ error: "Missing message id for update" }, 400);
        }
        const updateKeys = Object.keys(body).filter((k) => k !== 'id' && k !== 'conversation_id' && k !== 'sender_id');
        if (updateKeys.length === 0) return jsonResponse({ success: true, data: body });
        for (const k of updateKeys) {
          if (!/^[a-zA-Z0-9_]+$/.test(k)) return jsonResponse({ error: "Invalid column name" }, 400);
        }

        const isOnlyReadOrMeta = updateKeys.every((k) => k === 'is_read' || k === 'metadata');
        const setClause = updateKeys.map((k) => `${k} = ?`).join(', ');
        const args = updateKeys.map((k) => body[k]);
        args.push(msgId, userId);

        if (db) {
          if (isOnlyReadOrMeta) {
            await db.execute({
              sql: `UPDATE messages SET ${setClause} WHERE id = ? AND conversation_id IN (SELECT conversation_id FROM conversation_members WHERE user_id = ?)`,
              args,
            });
          } else {
            await db.execute({
              sql: `UPDATE messages SET ${setClause} WHERE id = ? AND sender_id = ?`,
              args,
            });
          }
        }
        return jsonResponse({ success: true, data: body });
      }

      // Standard single-PK update
      const isUserPrefs = table === 'user_preferences';
      const primaryKeyCol = isUserPrefs ? 'user_id' : 'id';
      const primaryKeyValue = body[primaryKeyCol] || url.searchParams.get(`eq_${primaryKeyCol}`) || url.searchParams.get('eqValue');

      if (!primaryKeyValue) {
        return jsonResponse({ error: `Missing ${primaryKeyCol} for update` }, 400);
      }

      let updateKeys = Object.keys(body).filter((k) => k !== primaryKeyCol);
      if (table === 'users') {
        const forbiddenAttempt = updateKeys.find((k) => FORBIDDEN_USER_UPDATE_COLS.has(k));
        if (forbiddenAttempt) {
          return jsonResponse({ error: `Updating protected column '${forbiddenAttempt}' is not allowed` }, 403);
        }
        updateKeys = updateKeys.filter((k) => !FORBIDDEN_USER_UPDATE_COLS.has(k));
      }

      if (updateKeys.length === 0) {
        return jsonResponse({ success: true, data: body });
      }

      for (const key of updateKeys) {
        if (!/^[a-zA-Z0-9_]+$/.test(key)) {
          return jsonResponse({ error: "Invalid column name" }, 400);
        }
      }

      const setClause = updateKeys.map((k) => `${k} = ?`).join(', ');
      const args = updateKeys.map((k) => body[k]);
      args.push(primaryKeyValue);

      let rlsClause = '';
      if (table === 'posts' || table === 'post_comments') {
        rlsClause = ` AND author_id = ?`;
        args.push(userId);
      } else if (table === 'notes') {
        rlsClause = ` AND (author_id = ? OR community_id IS NOT NULL)`;
        args.push(userId);
      } else if (table === 'communities') {
        rlsClause = ` AND created_by = ?`;
        args.push(userId);
      } else if (table === 'users') {
        rlsClause = ` AND id = ?`;
        args.push(userId);
      } else if (table === 'conversations') {
        rlsClause = ` AND id IN (SELECT conversation_id FROM conversation_members WHERE user_id = ?)`;
        args.push(userId);
      } else if (table === 'connections') {
        rlsClause = ` AND (user_id = ? OR friend_id = ?)`;
        args.push(userId, userId);
      } else if (table === 'ai_messages') {
        rlsClause = ` AND conversation_id IN (SELECT id FROM ai_conversations WHERE user_id = ?)`;
        args.push(userId);
      } else if (!isUserPrefs && !ADMIN_ONLY_WRITE_TABLES.has(table) && table !== 'ai_prompts') {
        rlsClause = ` AND user_id = ?`;
        args.push(userId);
      }

      if (db) {
        await db.execute({
          sql: `UPDATE ${table} SET ${setClause} WHERE ${primaryKeyCol} = ?${rlsClause}`,
          args,
        });
      }
      return jsonResponse({ success: true, data: body });
    }

    // ── POST (Insert) ───────────────────────────────────────────────────────
    if (request.method === "POST") {
      const body: any = await request.json();

      // Always enforce ownership columns on insert
      if (table === 'posts' || table === 'notes' || table === 'post_comments') {
        body.author_id = userId;
      } else if (table === 'communities') {
        body.created_by = userId;
      } else if (table === 'messages') {
        body.sender_id = userId;
        if (!body.conversation_id) {
          return jsonResponse({ error: "conversation_id is required" }, 400);
        }
        if (db) {
          const memberCheck = await db.execute({
            sql: "SELECT 1 FROM conversation_members WHERE conversation_id = ? AND user_id = ?",
            args: [body.conversation_id, userId],
          });
          if (memberCheck.rows.length === 0) {
            return jsonResponse({ error: "Not a member of this conversation" }, 403);
          }
        }
      } else if (table === 'community_members') {
        // Prevent self-assigning elevated roles on join unless creating own community
        if (!body.user_id) body.user_id = userId;
        if (body.role === 'owner' || Number(body.role_level || 1) >= 5) {
          // Allow only if actor is the community creator
          const commRes = db ? await db.execute({
            sql: "SELECT created_by FROM communities WHERE id = ?",
            args: [body.community_id],
          }) : { rows: [] };
          if (commRes.rows[0]?.created_by !== userId) {
            body.role = 'member';
            body.role_level = 1;
          }
        }
      } else if (table === 'moderation_reports') {
        body.reporter_id = userId;
        body.status = 'pending';
      } else if (table === 'ai_messages' || table === 'ai_prompts' || table === 'conversations' || table === 'conversation_members') {
        // Skip user_id overwrite on these tables (ai_messages/prompts/conversations have no user_id; conversation_members may add a peer)
      } else {
        body.user_id = userId;
      }

      if (table === 'notes') {
        delete body.is_verified; // Only admin can verify notes
      }
      if (table === 'communities') {
        delete body.is_verified; // Only admin can verify communities
      }

      const isUserPrefs = table === 'user_preferences';
      if (isUserPrefs && db) {
        const exists = await db.execute({
          sql: `SELECT 1 FROM user_preferences WHERE user_id = ?`,
          args: [body.user_id],
        });
        if (exists.rows.length > 0) {
          const updateKeys = Object.keys(body).filter((k) => k !== 'user_id' && /^[a-zA-Z0-9_]+$/.test(k));
          if (updateKeys.length > 0) {
            const setClause = updateKeys.map((k) => `${k} = ?`).join(', ');
            const args = updateKeys.map((k) => body[k]);
            args.push(body.user_id);
            await db.execute({
              sql: `UPDATE user_preferences SET ${setClause} WHERE user_id = ?`,
              args,
            });
          }
          return jsonResponse({ success: true, data: body });
        }
      }

      const tablesWithoutId = ['community_members', 'post_likes', 'conversation_members', 'user_preferences'];
      if (!body.id && !tablesWithoutId.includes(table)) {
        body.id = crypto.randomUUID();
      }

      const keys = Object.keys(body);
      for (const key of keys) {
        if (!/^[a-zA-Z0-9_]+$/.test(key)) {
          return jsonResponse({ error: "Invalid column name" }, 400);
        }
      }
      const placeholders = keys.map(() => '?').join(', ');
      const args = keys.map((k) => body[k]);

      if (db) {
        await db.execute({
          sql: `INSERT INTO ${table} (${keys.join(', ')}) VALUES (${placeholders})`,
          args,
        });
      }
      return jsonResponse({ success: true, data: body });
    }

    // ── DELETE ──────────────────────────────────────────────────────────────
    if (request.method === "DELETE") {
      const whereClauses: string[] = [];
      const args: any[] = [];

      const eqColumn = url.searchParams.get("eqColumn");
      const eqValue = url.searchParams.get("eqValue");
      if (eqColumn && eqValue !== null && /^[a-zA-Z0-9_]+$/.test(eqColumn)) {
        whereClauses.push(`${eqColumn} = ?`);
        args.push(eqValue);
      }

      url.searchParams.forEach((val, key) => {
        if (key.startsWith('eq_')) {
          const col = key.slice(3);
          if (/^[a-zA-Z0-9_]+$/.test(col)) {
            whereClauses.push(`${col} = ?`);
            args.push(val);
          }
        }
      });

      if (whereClauses.length === 0) {
        return jsonResponse({ error: "Missing delete conditions" }, 400);
      }

      // RLS
      let rlsClause = '';
      if (table === 'posts' || table === 'notes' || table === 'post_comments') {
        rlsClause = ` AND author_id = ?`;
        args.push(userId);
      } else if (table === 'communities') {
        rlsClause = ` AND created_by = ?`;
        args.push(userId);
      } else if (table === 'community_members') {
        const commId = url.searchParams.get('eq_community_id');
        const targetUid = url.searchParams.get('eq_user_id');
        if (targetUid && targetUid !== userId && commId && db) {
          const [actorRes, targetRes] = await Promise.all([
            db.execute({
              sql: "SELECT role_level FROM community_members WHERE community_id = ? AND user_id = ?",
              args: [commId, userId],
            }),
            db.execute({
              sql: "SELECT role_level FROM community_members WHERE community_id = ? AND user_id = ?",
              args: [commId, targetUid],
            }),
          ]);
          const actorLevel = Number(actorRes.rows[0]?.role_level || 0);
          const targetLevel = Number(targetRes.rows[0]?.role_level || 0);
          if (actorLevel <= targetLevel) {
            return jsonResponse({ error: "Insufficient role level to remove member" }, 403);
          }
        } else {
          rlsClause = ` AND user_id = ?`;
          args.push(userId);
        }
      } else if (table === 'messages') {
        rlsClause = ` AND sender_id = ?`;
        args.push(userId);
      } else if (table === 'conversations') {
        rlsClause = ` AND id IN (SELECT conversation_id FROM conversation_members WHERE user_id = ?)`;
        args.push(userId);
      } else if (table === 'connections') {
        rlsClause = ` AND (user_id = ? OR friend_id = ?)`;
        args.push(userId, userId);
      } else if (!ADMIN_ONLY_WRITE_TABLES.has(table) && table !== 'ai_prompts') {
        rlsClause = ` AND user_id = ?`;
        args.push(userId);
      }

      if (db) {
        await db.execute({
          sql: `DELETE FROM ${table} WHERE ${whereClauses.join(' AND ')}${rlsClause}`,
          args,
        });
      }
      return jsonResponse({ success: true });
    }

    return new Response(JSON.stringify({ error: "Method not allowed" }), {
      status: 405,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err: any) {
    console.error(`Dynamic API error [${table}]:`, err);
    return jsonResponse({ error: err.message || "Internal Server Error" }, 500);
  }
}
