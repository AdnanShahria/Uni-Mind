// API routes for DashboardPage
import type { Client } from "@libsql/client/web";
import type { DbAdapter } from "../../db";
import { corsHeaders, requireAuth, jsonResponse } from "../../utils";

const FALLBACK_SUGGESTIONS = [
  {
    id: 'sugg-fb1',
    title: 'Schedule Your Study Week',
    reason: 'Create upcoming tasks in the planner to build structured study habits.',
    icon: 'Zap',
    action: 'Go to Planner',
    path: '/app/planner'
  },
  {
    id: 'sugg-fb2',
    title: 'Upload Course Materials',
    reason: 'Add slides or lecture notes to generate custom study plans and mind maps.',
    icon: 'BookOpen',
    action: 'Upload Notes',
    path: '/app/notes'
  },
  {
    id: 'sugg-fb3',
    title: 'Explore Peer Communities',
    reason: 'Join active class forums or study groups to collaborate on projects.',
    icon: 'Users',
    action: 'Join Groups',
    path: '/app/communities'
  }
];

function buildStats(
  notesCount: number,
  notesWeekCount: number,
  aiQueriesCount: number,
  aiQueriesTodayCount: number,
  streak: number,
  connectionsCount: number,
  connectionsWeekCount: number
) {
  return [
    {
      label: 'Notes Uploaded',
      value: String(notesCount),
      change: `+${notesWeekCount} this week`,
      icon: 'StickyNote',
      color: 'from-amber-500/20 to-orange-500/20',
      borderColor: 'border-amber-500/20',
      iconColor: 'text-amber-400',
      changeColor: 'text-emerald-400',
      path: '/app/notes'
    },
    {
      label: 'AI Queries',
      value: String(aiQueriesCount),
      change: `+${aiQueriesTodayCount} today`,
      icon: 'Brain',
      color: 'from-purple-500/20 to-violet-500/20',
      borderColor: 'border-purple-500/20',
      iconColor: 'text-purple-400',
      changeColor: 'text-emerald-400',
      path: '/app/ai'
    },
    {
      label: 'Study Streak',
      value: String(streak),
      change: 'days straight 🔥',
      icon: 'Flame',
      color: 'from-rose-500/20 to-pink-500/20',
      borderColor: 'border-rose-500/20',
      iconColor: 'text-rose-400',
      changeColor: 'text-orange-400',
      path: '/app/planner'
    },
    {
      label: 'Connections',
      value: String(connectionsCount),
      change: `+${connectionsWeekCount} new peers`,
      icon: 'Users',
      color: 'from-cyan-500/20 to-teal-500/20',
      borderColor: 'border-cyan-500/20',
      iconColor: 'text-cyan-400',
      changeColor: 'text-emerald-400',
      path: '/app/communities'
    }
  ];
}

export const handleDashboardPageRoute = async (
  url: URL,
  request: Request,
  db: DbAdapter | Client | null,
  env: any
): Promise<Response | null> => {
  if (url.pathname === '/api/dashboard/data' && request.method === 'GET') {
    let payload;
    try { payload = await requireAuth(request, env); } catch (err: any) { return jsonResponse({ error: err.message }, 500); }
    if (!payload) {
      return jsonResponse({ error: "Unauthorized" }, 401);
    }
    const userId = payload.userId;

    if (!db) {
      return new Response(JSON.stringify({
        success: true,
        data: {
          stats: buildStats(0, 0, 0, 0, 0, 0, 0),
          upcomingTasks: [],
          pinnedResources: [],
          aiSuggestions: FALLBACK_SUGGESTIONS
        }
      }), {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" }
      });
    }

    const safeQuery = async (sql: string, args: any[] = []): Promise<{ rows: any[] }> => {
      try {
        const res = await (db as DbAdapter).execute({ sql, args });
        return { rows: Array.isArray(res?.rows) ? res.rows : [] };
      } catch (err) {
        console.warn("[DashboardPage] Query skipped:", err);
        return { rows: [] };
      }
    };

    try {
      const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();
      const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
      const threeDaysFromNow = new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString();

      let notesCount = 0;
      let notesWeekCount = 0;
      let aiQueriesCount = 0;
      let aiQueriesTodayCount = 0;
      let streak = 0;
      let connectionsCount = 0;
      let connectionsWeekCount = 0;
      let taskRows: any[] = [];
      let noteRows: any[] = [];
      let suggestionRows: any[] = [];
      let dueTaskRows: any[] = [];
      let noteWithoutFlashcardRows: any[] = [];

      const batchStatements = [
        {
          sql: `SELECT
                  (SELECT COUNT(*) FROM notes WHERE author_id = ?) AS notesCount,
                  (SELECT COUNT(*) FROM notes WHERE author_id = ? AND created_at >= ?) AS notesWeekCount,
                  (SELECT COUNT(*) FROM ai_messages m JOIN ai_conversations c ON m.conversation_id = c.id WHERE c.user_id = ? AND m.role = 'user') AS aiQueriesCount,
                  (SELECT COUNT(*) FROM ai_messages m JOIN ai_conversations c ON m.conversation_id = c.id WHERE c.user_id = ? AND m.role = 'user' AND m.created_at >= ?) AS aiQueriesTodayCount,
                  (SELECT study_streak FROM users WHERE id = ?) AS streak,
                  (SELECT COUNT(*) FROM connections WHERE (user_id = ? OR friend_id = ?) AND status = 'accepted') AS connectionsCount,
                  (SELECT COUNT(*) FROM connections WHERE (user_id = ? OR friend_id = ?) AND status = 'accepted' AND created_at >= ?) AS connectionsWeekCount`,
          args: [
            userId,
            userId, sevenDaysAgo,
            userId,
            userId, oneDayAgo,
            userId,
            userId, userId,
            userId, userId, sevenDaysAgo
          ]
        },
        {
          sql: "SELECT id, title, due_date, priority, status FROM tasks WHERE user_id = ? AND status = 'pending' ORDER BY due_date ASC LIMIT 4",
          args: [userId]
        },
        {
          sql: "SELECT id, title, content, created_at FROM notes WHERE author_id = ? ORDER BY created_at DESC LIMIT 4",
          args: [userId]
        },
        {
          sql: "SELECT * FROM ai_suggestions WHERE user_id = ? ORDER BY created_at DESC LIMIT 3",
          args: [userId]
        },
        {
          sql: "SELECT title, due_date FROM tasks WHERE user_id = ? AND status = 'pending' AND due_date <= ? ORDER BY due_date ASC LIMIT 1",
          args: [userId, threeDaysFromNow]
        },
        {
          sql: `SELECT n.id, n.title
                FROM notes n
                LEFT JOIN flashcards f ON n.id = f.note_id AND f.user_id = n.author_id
                WHERE n.author_id = ? AND f.id IS NULL
                LIMIT 1`,
          args: [userId]
        }
      ];

      let batchSucceeded = false;
      if (typeof (db as any).batch === 'function') {
        try {
          const [
            kpiRes,
            tasksRes,
            notesRes,
            suggestionsRes,
            dueTasksRes,
            noFlashcardRes
          ] = await (db as DbAdapter).batch(batchStatements);

          const kpi = kpiRes?.rows?.[0] || {};
          notesCount = Number(kpi.notesCount || 0);
          notesWeekCount = Number(kpi.notesWeekCount || 0);
          aiQueriesCount = Number(kpi.aiQueriesCount || 0);
          aiQueriesTodayCount = Number(kpi.aiQueriesTodayCount || 0);
          streak = Number(kpi.streak || 0);
          connectionsCount = Number(kpi.connectionsCount || 0);
          connectionsWeekCount = Number(kpi.connectionsWeekCount || 0);
          taskRows = Array.isArray(tasksRes?.rows) ? tasksRes.rows : [];
          noteRows = Array.isArray(notesRes?.rows) ? notesRes.rows : [];
          suggestionRows = Array.isArray(suggestionsRes?.rows) ? suggestionsRes.rows : [];
          dueTaskRows = Array.isArray(dueTasksRes?.rows) ? dueTasksRes.rows : [];
          noteWithoutFlashcardRows = Array.isArray(noFlashcardRes?.rows) ? noFlashcardRes.rows : [];
          batchSucceeded = true;
        } catch (batchErr) {
          console.warn("[DashboardPage] Batch query failed, falling back to isolated queries:", batchErr);
        }
      }

      if (!batchSucceeded) {
        const [
          notesCountRes,
          notesWeekCountRes,
          aiQueriesCountRes,
          aiQueriesTodayCountRes,
          streakRes,
          connectionsCountRes,
          connectionsWeekCountRes,
          tasksRes,
          notesRes,
          suggestionsRes,
          dueTasksRes,
          noteWithoutFlashcardsRes
        ] = await Promise.all([
          safeQuery("SELECT COUNT(*) as count FROM notes WHERE author_id = ?", [userId]),
          safeQuery("SELECT COUNT(*) as count FROM notes WHERE author_id = ? AND created_at >= ?", [userId, sevenDaysAgo]),
          safeQuery(
            "SELECT COUNT(*) as count FROM ai_messages m JOIN ai_conversations c ON m.conversation_id = c.id WHERE c.user_id = ? AND m.role = 'user'",
            [userId]
          ),
          safeQuery(
            "SELECT COUNT(*) as count FROM ai_messages m JOIN ai_conversations c ON m.conversation_id = c.id WHERE c.user_id = ? AND m.role = 'user' AND m.created_at >= ?",
            [userId, oneDayAgo]
          ),
          safeQuery("SELECT study_streak FROM users WHERE id = ?", [userId]),
          safeQuery(
            "SELECT COUNT(*) as count FROM connections WHERE (user_id = ? OR friend_id = ?) AND status = 'accepted'",
            [userId, userId]
          ),
          safeQuery(
            "SELECT COUNT(*) as count FROM connections WHERE (user_id = ? OR friend_id = ?) AND status = 'accepted' AND created_at >= ?",
            [userId, userId, sevenDaysAgo]
          ),
          safeQuery(
            "SELECT id, title, due_date, priority, status FROM tasks WHERE user_id = ? AND status = 'pending' ORDER BY due_date ASC LIMIT 4",
            [userId]
          ),
          safeQuery(
            "SELECT id, title, content, created_at FROM notes WHERE author_id = ? ORDER BY created_at DESC LIMIT 4",
            [userId]
          ),
          safeQuery(
            "SELECT * FROM ai_suggestions WHERE user_id = ? ORDER BY created_at DESC LIMIT 3",
            [userId]
          ),
          safeQuery(
            "SELECT title, due_date FROM tasks WHERE user_id = ? AND status = 'pending' AND due_date <= ? ORDER BY due_date ASC LIMIT 1",
            [userId, threeDaysFromNow]
          ),
          safeQuery(
            `SELECT n.id, n.title
             FROM notes n
             LEFT JOIN flashcards f ON n.id = f.note_id AND f.user_id = n.author_id
             WHERE n.author_id = ? AND f.id IS NULL
             LIMIT 1`,
            [userId]
          )
        ]);

        notesCount = Number(notesCountRes.rows[0]?.count || 0);
        notesWeekCount = Number(notesWeekCountRes.rows[0]?.count || 0);
        aiQueriesCount = Number(aiQueriesCountRes.rows[0]?.count || 0);
        aiQueriesTodayCount = Number(aiQueriesTodayCountRes.rows[0]?.count || 0);
        streak = Number(streakRes.rows[0]?.study_streak || 0);
        connectionsCount = Number(connectionsCountRes.rows[0]?.count || 0);
        connectionsWeekCount = Number(connectionsWeekCountRes.rows[0]?.count || 0);
        taskRows = tasksRes.rows;
        noteRows = notesRes.rows;
        suggestionRows = suggestionsRes.rows;
        dueTaskRows = dueTasksRes.rows;
        noteWithoutFlashcardRows = noteWithoutFlashcardsRes.rows;
      }

      const stats = buildStats(
        notesCount,
        notesWeekCount,
        aiQueriesCount,
        aiQueriesTodayCount,
        streak,
        connectionsCount,
        connectionsWeekCount
      );

      // 2. Format Upcoming Tasks
      const upcomingTasks = taskRows.map((t: any) => {
        const d = new Date(t.due_date);
        return {
          id: t.id,
          title: t.title,
          date: isNaN(d.getTime()) ? '' : `${d.toLocaleString('default', { month: 'short' })} ${d.getDate()}`,
          color: t.priority === 'high' ? 'bg-red-500' : t.priority === 'medium' ? 'bg-amber-500' : 'bg-emerald-500'
        };
      });

      // 3. Format Pinned Resources
      const pinnedResources = noteRows.map((n: any) => {
        let snippet = '';
        if (typeof n.content === 'string') {
          snippet = n.content.replace(/<[^>]+>/g, '').substring(0, 60);
          if (n.content.length > 60) snippet += '...';
        } else {
          snippet = 'Study Document';
        }
        const createdDate = new Date(n.created_at);
        return {
          id: n.id,
          title: n.title || 'Untitled Note',
          type: 'document',
          snippet,
          time: isNaN(createdDate.getTime()) ? '' : createdDate.toLocaleDateString(),
          path: '/app/notes'
        };
      });

      // 4. Format/Generate AI Suggestions
      let aiSuggestions = suggestionRows.map((s: any) => ({
        id: s.id,
        title: s.title,
        reason: s.reason,
        icon: s.icon,
        action: s.action,
        path: s.path
      }));

      if (aiSuggestions.length === 0) {
        const dynamicSuggestions: any[] = [];

        if (dueTaskRows.length > 0) {
          const task = dueTaskRows[0];
          dynamicSuggestions.push({
            id: 'sugg-task',
            title: `Review "${task.title}"`,
            reason: 'This task is due soon. Focus on this to stay on track.',
            icon: 'Zap',
            action: 'Go to Planner',
            path: '/app/planner'
          });
        }

        if (noteWithoutFlashcardRows.length > 0) {
          const note = noteWithoutFlashcardRows[0];
          dynamicSuggestions.push({
            id: 'sugg-note',
            title: `Generate Flashcards for "${note.title}"`,
            reason: 'Create active recall flashcards to lock in key concepts.',
            icon: 'BookOpen',
            action: 'Open Notes',
            path: '/app/notes'
          });
        }

        if (connectionsCount < 5) {
          dynamicSuggestions.push({
            id: 'sugg-conn',
            title: 'Grow Your Academic Network',
            reason: 'Connect with peers in your courses to share study guides and collaborate.',
            icon: 'Users',
            action: 'Find Peers',
            path: '/app/communities'
          });
        }

        for (const fb of FALLBACK_SUGGESTIONS) {
          if (dynamicSuggestions.length >= 3) break;
          if (!dynamicSuggestions.some(s => s.icon === fb.icon)) {
            dynamicSuggestions.push(fb);
          }
        }
        for (const fb of FALLBACK_SUGGESTIONS) {
          if (dynamicSuggestions.length >= 3) break;
          if (!dynamicSuggestions.some(s => s.id === fb.id)) {
            dynamicSuggestions.push(fb);
          }
        }

        aiSuggestions = dynamicSuggestions;
      }

      return new Response(JSON.stringify({
        success: true,
        data: {
          stats,
          upcomingTasks,
          pinnedResources,
          aiSuggestions
        }
      }), {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" }
      });

    } catch (err: any) {
      console.error("Dashboard API Error:", err);
      return new Response(JSON.stringify({
        success: true,
        data: {
          stats: buildStats(0, 0, 0, 0, 0, 0, 0),
          upcomingTasks: [],
          pinnedResources: [],
          aiSuggestions: FALLBACK_SUGGESTIONS
        }
      }), {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" }
      });
    }
  }

  return null;
};

