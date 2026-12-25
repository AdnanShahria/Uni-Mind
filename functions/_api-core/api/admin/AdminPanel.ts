import {
  generateUUID,
  jsonResponse,
  requireAdmin,
  logAdminAudit,
} from "../../utils";
import { seedFullDemoWorkspace } from "../../demoSeed";

const ALLOWED_USER_STATUS = new Set(['active', 'suspended']);
const ALLOWED_REPORT_ACTIONS = new Set(['dismiss', 'resolve', 'remove_content']);
const ALLOWED_SEVERITIES = new Set(['info', 'success', 'warning', 'critical']);

export const handleAdminPanelRoute = async (
  url: URL,
  request: Request,
  db: any,
  env?: any
): Promise<Response | null> => {
  if (!url.pathname.startsWith('/api/admin/')) return null;

  const { user: admin, errorResponse } = await requireAdmin(request, db, env || {});
  if (errorResponse) return errorResponse;

  try {
    // ── GET /api/admin/overview ────────────────────────────────────────────
    if (url.pathname === '/api/admin/overview' && request.method === 'GET') {
      const sevenDaysAgo = new Date(Date.now() - 7 * 86400000).toISOString();
      const [
        totalsRes,
        instRes,
        recentPostsRes,
        recentNotesRes,
        recentSessionsRes,
      ] = await db.batch([
        {
          sql: `SELECT
                  (SELECT COUNT(*) FROM users) AS users,
                  (SELECT COUNT(*) FROM notes) AS notes,
                  (SELECT COUNT(*) FROM posts) AS posts,
                  (SELECT COUNT(*) FROM communities) AS communities,
                  (SELECT COUNT(*) FROM tasks) AS tasks,
                  (SELECT COUNT(*) FROM exam_papers) AS exam_papers,
                  (SELECT COUNT(*) FROM quiz_attempts) AS quiz_attempts,
                  (SELECT COUNT(*) FROM moderation_reports WHERE status = 'pending') AS pendingReports,
                  (SELECT COUNT(*) FROM metadata_requests WHERE status = 'pending') AS pendingMetadata,
                  (SELECT COUNT(*) FROM system_announcements WHERE is_active = 1) AS activeAnnouncements,
                  (SELECT COALESCE(SUM(duration_minutes), 0) FROM study_sessions) AS totalStudyMinutes`,
          args: [],
        },
        {
          sql: "SELECT institution, COUNT(*) AS count FROM users GROUP BY institution ORDER BY count DESC LIMIT 8",
          args: [],
        },
        {
          sql: "SELECT created_at FROM posts WHERE created_at >= ?",
          args: [sevenDaysAgo],
        },
        {
          sql: "SELECT created_at FROM notes ORDER BY created_at DESC LIMIT 200",
          args: [],
        },
        {
          sql: "SELECT created_at, duration_minutes FROM study_sessions ORDER BY created_at DESC LIMIT 200",
          args: [],
        },
      ]);

      const totalsRow = totalsRes?.rows?.[0] || {};

      // Build 7-day activity series
      const dayBuckets = new Map<string, { date: string; label: string; posts: number; notes: number; studyMinutes: number }>();
      for (let i = 6; i >= 0; i--) {
        const d = new Date(Date.now() - i * 86400000);
        const key = d.toISOString().slice(0, 10);
        const label = d.toLocaleDateString('en-US', { weekday: 'short' });
        dayBuckets.set(key, { date: key, label, posts: 0, notes: 0, studyMinutes: 0 });
      }
      for (const r of recentPostsRes?.rows || []) {
        const k = String(r.created_at || '').slice(0, 10);
        if (dayBuckets.has(k)) dayBuckets.get(k)!.posts++;
      }
      for (const r of recentNotesRes?.rows || []) {
        const k = String(r.created_at || '').slice(0, 10);
        if (dayBuckets.has(k)) dayBuckets.get(k)!.notes++;
      }
      for (const r of recentSessionsRes?.rows || []) {
        const k = String(r.created_at || '').slice(0, 10);
        if (dayBuckets.has(k)) dayBuckets.get(k)!.studyMinutes += Number(r.duration_minutes || 0);
      }

      const institutions = (instRes?.rows || []).map((r: any) => ({
        name: String(r.institution || 'Unknown').split(' | ')[0],
        count: Number(r.count || 0),
      }));

      return jsonResponse({
        success: true,
        data: {
          totals: {
            users: Number(totalsRow.users || 0),
            notes: Number(totalsRow.notes || 0),
            posts: Number(totalsRow.posts || 0),
            communities: Number(totalsRow.communities || 0),
            tasks: Number(totalsRow.tasks || 0),
            exam_papers: Number(totalsRow.exam_papers || 0),
            quiz_attempts: Number(totalsRow.quiz_attempts || 0),
            pendingReports: Number(totalsRow.pendingReports || 0),
            pendingMetadata: Number(totalsRow.pendingMetadata || 0),
            activeAnnouncements: Number(totalsRow.activeAnnouncements || 0),
            totalStudyMinutes: Number(totalsRow.totalStudyMinutes || 0),
          },
          activitySeries: Array.from(dayBuckets.values()),
          institutions,
          dbHealth: { status: 'healthy', timestamp: new Date().toISOString() },
        },
      });
    }

    // ── GET /api/admin/users ───────────────────────────────────────────────
    if (url.pathname === '/api/admin/users' && request.method === 'GET') {
      const q = (url.searchParams.get('q') || '').trim();
      const role = (url.searchParams.get('role') || '').trim();
      const status = (url.searchParams.get('status') || '').trim();

      const where: string[] = [];
      const args: any[] = [];
      if (q) {
        where.push('(name LIKE ? OR email LIKE ? OR institution LIKE ? OR major LIKE ?)');
        const pat = `%${q}%`;
        args.push(pat, pat, pat, pat);
      }
      if (role && role !== 'all') {
        where.push('LOWER(role) = ?');
        args.push(role.toLowerCase());
      }
      if (status && status !== 'all') {
        where.push('LOWER(status) = ?');
        args.push(status.toLowerCase());
      }

      const sql = `SELECT id, email, name, institution, major, session, role, status,
                          verified_educator, knowledge_score, study_streak, badges, avatar_url, created_at
                   FROM users${where.length ? ' WHERE ' + where.join(' AND ') : ''}
                   ORDER BY created_at DESC LIMIT 200`;
      const res = await db.execute({ sql, args });
      return jsonResponse({ success: true, data: res.rows });
    }

    // ── PUT /api/admin/users ───────────────────────────────────────────────
    if (url.pathname === '/api/admin/users' && request.method === 'PUT') {
      const body: any = await request.json();
      const targetId = String(body.id || '').trim();
      if (!targetId) return jsonResponse({ error: "User id is required" }, 400);

      const updates: string[] = [];
      const args: any[] = [];
      const auditDetails: Record<string, any> = {};

      if (body.role !== undefined) {
        const newRole = String(body.role).trim();
        if (targetId === admin.id && newRole.toLowerCase() !== 'admin') {
          return jsonResponse({ error: "You cannot demote yourself from admin." }, 400);
        }
        updates.push('role = ?');
        args.push(newRole);
        auditDetails.role = newRole;
      }

      if (body.status !== undefined) {
        const newStatus = String(body.status).trim().toLowerCase();
        if (!ALLOWED_USER_STATUS.has(newStatus)) {
          return jsonResponse({ error: "Invalid status. Use 'active' or 'suspended'." }, 400);
        }
        if (targetId === admin.id && newStatus === 'suspended') {
          return jsonResponse({ error: "You cannot suspend your own admin account." }, 400);
        }
        updates.push('status = ?');
        args.push(newStatus);
        auditDetails.status = newStatus;
      }

      if (body.verified_educator !== undefined) {
        const verified = body.verified_educator ? 1 : 0;
        updates.push('verified_educator = ?');
        args.push(verified);
        auditDetails.verified_educator = Boolean(verified);
      }

      if (updates.length === 0) {
        return jsonResponse({ error: "No valid fields to update" }, 400);
      }

      updates.push('updated_at = ?');
      args.push(new Date().toISOString(), targetId);

      await db.execute({
        sql: `UPDATE users SET ${updates.join(', ')} WHERE id = ?`,
        args,
      });

      await logAdminAudit(db, admin, 'update_user', 'user', targetId, auditDetails);

      const updated = await db.execute({
        sql: `SELECT id, email, name, institution, major, role, status, verified_educator, knowledge_score, study_streak
              FROM users WHERE id = ?`,
        args: [targetId],
      });
      return jsonResponse({ success: true, data: updated.rows[0] || null });
    }

    // ── GET /api/admin/moderation ──────────────────────────────────────────
    if (url.pathname === '/api/admin/moderation' && request.method === 'GET') {
      const status = (url.searchParams.get('status') || '').trim().toLowerCase();
      const sql = status && status !== 'all'
        ? `SELECT r.*, u.name AS reporter_name, u.email AS reporter_email
           FROM moderation_reports r
           LEFT JOIN users u ON r.reporter_id = u.id
           WHERE LOWER(r.status) = ?
           ORDER BY r.created_at DESC`
        : `SELECT r.*, u.name AS reporter_name, u.email AS reporter_email
           FROM moderation_reports r
           LEFT JOIN users u ON r.reporter_id = u.id
           ORDER BY CASE WHEN r.status = 'pending' THEN 0 ELSE 1 END, r.created_at DESC`;
      const args = status && status !== 'all' ? [status] : [];
      const res = await db.execute({ sql, args });
      return jsonResponse({ success: true, data: res.rows });
    }

    // ── PUT /api/admin/moderation ──────────────────────────────────────────
    if (url.pathname === '/api/admin/moderation' && request.method === 'PUT') {
      const body: any = await request.json();
      const reportId = String(body.id || '').trim();
      const action = String(body.action || '').trim().toLowerCase();
      const resolutionNote = body.resolution_note ? String(body.resolution_note).trim() : null;

      if (!reportId || !ALLOWED_REPORT_ACTIONS.has(action)) {
        return jsonResponse({ error: "Invalid report id or action" }, 400);
      }

      const repRes = await db.execute({
        sql: "SELECT * FROM moderation_reports WHERE id = ?",
        args: [reportId],
      });
      if (repRes.rows.length === 0) {
        return jsonResponse({ error: "Report not found" }, 404);
      }
      const report = repRes.rows[0];
      const now = new Date().toISOString();

      let removedTarget = false;
      if (action === 'remove_content') {
        const targetType = String(report.target_type || '').toLowerCase();
        const targetId = String(report.target_id || '');
        if (targetId) {
          if (targetType === 'post' || targetType === 'posts') {
            await db.execute({ sql: "DELETE FROM posts WHERE id = ?", args: [targetId] });
            removedTarget = true;
          } else if (targetType === 'note' || targetType === 'notes') {
            await db.execute({ sql: "DELETE FROM notes WHERE id = ?", args: [targetId] });
            removedTarget = true;
          } else if (targetType === 'comment' || targetType === 'post_comments') {
            await db.execute({ sql: "DELETE FROM post_comments WHERE id = ?", args: [targetId] });
            removedTarget = true;
          }
        }
      }

      const newStatus = action === 'dismiss' ? 'dismissed' : 'resolved';
      await db.execute({
        sql: `UPDATE moderation_reports
              SET status = ?, resolved_by = ?, resolution_note = ?, resolved_at = ?
              WHERE id = ?`,
        args: [newStatus, admin.id, resolutionNote || (removedTarget ? 'Content removed by admin.' : null), now, reportId],
      });

      await logAdminAudit(db, admin, `moderation_${action}`, 'moderation_report', reportId, {
        target_type: report.target_type,
        target_id: report.target_id,
        removedTarget,
        resolution_note: resolutionNote,
      });

      return jsonResponse({ success: true, data: { id: reportId, status: newStatus, removedTarget } });
    }

    // ── /api/admin/announcements ───────────────────────────────────────────
    if (url.pathname === '/api/admin/announcements') {
      if (request.method === 'GET') {
        const res = await db.execute("SELECT * FROM system_announcements ORDER BY created_at DESC");
        return jsonResponse({ success: true, data: res.rows });
      }

      if (request.method === 'POST') {
        const body: any = await request.json();
        const title = String(body.title || '').trim();
        const message = String(body.message || '').trim();
        const severity = ALLOWED_SEVERITIES.has(String(body.severity || 'info').toLowerCase())
          ? String(body.severity || 'info').toLowerCase()
          : 'info';
        const targetInstitution = body.target_institution ? String(body.target_institution).trim() : null;

        if (!title || !message) {
          return jsonResponse({ error: "Title and message are required" }, 400);
        }

        const id = generateUUID();
        const createdAt = new Date().toISOString();
        await db.execute({
          sql: `INSERT INTO system_announcements (id, title, message, severity, target_institution, is_active, created_by, created_at)
                VALUES (?, ?, ?, ?, ?, 1, ?, ?)`,
          args: [id, title, message, severity, targetInstitution, admin.id, createdAt],
        });

        await logAdminAudit(db, admin, 'create_announcement', 'system_announcement', id, { title, severity });
        return jsonResponse({
          success: true,
          data: { id, title, message, severity, target_institution: targetInstitution, is_active: 1, created_by: admin.id, created_at: createdAt },
        });
      }

      if (request.method === 'PUT') {
        const body: any = await request.json();
        const id = String(body.id || '').trim();
        if (!id) return jsonResponse({ error: "Announcement id is required" }, 400);

        const isActive = body.is_active ? 1 : 0;
        await db.execute({
          sql: "UPDATE system_announcements SET is_active = ? WHERE id = ?",
          args: [isActive, id],
        });

        await logAdminAudit(db, admin, 'toggle_announcement', 'system_announcement', id, { is_active: Boolean(isActive) });
        return jsonResponse({ success: true, data: { id, is_active: isActive } });
      }

      if (request.method === 'DELETE') {
        const id = url.searchParams.get('id');
        if (!id) return jsonResponse({ error: "Announcement id is required" }, 400);
        await db.execute({ sql: "DELETE FROM system_announcements WHERE id = ?", args: [id] });
        await logAdminAudit(db, admin, 'delete_announcement', 'system_announcement', id, null);
        return jsonResponse({ success: true });
      }
    }

    // ── /api/admin/content ─────────────────────────────────────────────────
    if (url.pathname === '/api/admin/content') {
      if (request.method === 'GET') {
        const [notesRes, commsRes] = await Promise.all([
          db.execute(`
            SELECT n.id, n.title, n.course, n.quality_score, n.is_verified, n.visibility, n.created_at, u.name AS author_name
            FROM notes n
            LEFT JOIN users u ON n.author_id = u.id
            ORDER BY n.created_at DESC
            LIMIT 50
          `),
          db.execute(`
            SELECT c.id, c.name, c.type, c.uni_name, c.icon, c.is_verified, c.created_at,
                   (SELECT COUNT(*) FROM community_members cm WHERE cm.community_id = c.id) AS member_count
            FROM communities c
            ORDER BY c.created_at DESC
            LIMIT 50
          `),
        ]);
        return jsonResponse({
          success: true,
          data: { notes: notesRes.rows, communities: commsRes.rows },
        });
      }

      if (request.method === 'PUT') {
        const body: any = await request.json();
        const type = String(body.type || '').toLowerCase();
        const id = String(body.id || '').trim();
        const isVerified = body.is_verified ? 1 : 0;

        if (!id || (type !== 'note' && type !== 'community')) {
          return jsonResponse({ error: "Invalid content type or id" }, 400);
        }

        const table = type === 'note' ? 'notes' : 'communities';
        await db.execute({
          sql: `UPDATE ${table} SET is_verified = ? WHERE id = ?`,
          args: [isVerified, id],
        });

        // Award +50 XP bonus to note author when newly verified
        if (type === 'note' && isVerified === 1) {
          const noteRes = await db.execute({ sql: "SELECT author_id, title FROM notes WHERE id = ?", args: [id] });
          const authorId = noteRes.rows[0]?.author_id;
          if (authorId) {
            await db.execute({
              sql: "UPDATE users SET knowledge_score = COALESCE(knowledge_score, 0) + 50 WHERE id = ?",
              args: [authorId],
            });
          }
        }

        await logAdminAudit(db, admin, isVerified ? `verify_${type}` : `unverify_${type}`, type, id, { is_verified: Boolean(isVerified) });
        return jsonResponse({ success: true, data: { type, id, is_verified: isVerified } });
      }
    }

    // ── POST /api/admin/seed-demo ──────────────────────────────────────────
    if (url.pathname === '/api/admin/seed-demo' && request.method === 'POST') {
      const result = await seedFullDemoWorkspace(db, String(admin.id), String(admin.email));
      await logAdminAudit(db, admin, 'SEED_DEMO_DATA', 'system', 'workspace', result.seededCounts);
      return jsonResponse({ success: true, data: result });
    }

    // ── GET /api/admin/audit-logs ──────────────────────────────────────────
    if (url.pathname === '/api/admin/audit-logs' && request.method === 'GET') {
      const limit = Math.max(1, Math.min(200, Number(url.searchParams.get('limit') || 50)));
      const res = await db.execute({
        sql: "SELECT * FROM admin_audit_logs ORDER BY created_at DESC LIMIT ?",
        args: [limit],
      });
      return jsonResponse({ success: true, data: res.rows });
    }

    return jsonResponse({ error: "Admin endpoint not found" }, 404);
  } catch (err: any) {
    console.error("Admin API error:", err);
    return jsonResponse({ error: err.message || "Internal Server Error" }, 500);
  }
};
