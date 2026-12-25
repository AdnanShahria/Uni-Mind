// API routes for DashboardPage
import { Client } from "@libsql/client/web";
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

export const handleDashboardPageRoute = async (url: URL, request: Request, db: Client | null, env: any): Promise<Response | null> => {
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
        const res = await db.execute({ sql, args });
        return { rows: Array.isArray(res?.rows) ? res.rows : [] };
      } catch (err) {
        console.warn("[DashboardPage] Query skipped:", err);
        return { rows: [] };
      }
    };

    try {
      const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();
      const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();

      // 1. Fetch Stats in parallel (each isolated so missing optional table/column never crashes dashboard)
      const [
        notesCountRes,
        notesWeekCountRes,
        aiQueriesCountRes,
        aiQueriesTodayCountRes,
        streakRes,
        connectionsCountRes,
        connectionsWeekCountRes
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
        )
      ]);

      const notesCount = Number(notesCountRes.rows[0]?.count || 0);
      const notesWeekCount = Number(notesWeekCountRes.rows[0]?.count || 0);
      const aiQueriesCount = Number(aiQueriesCountRes.rows[0]?.count || 0);
      const aiQueriesTodayCount = Number(aiQueriesTodayCountRes.rows[0]?.count || 0);
      const streak = Number(streakRes.rows[0]?.study_streak || 0);
      const connectionsCount = Number(connectionsCountRes.rows[0]?.count || 0);
      const connectionsWeekCount = Number(connectionsWeekCountRes.rows[0]?.count || 0);

      const stats = buildStats(
        notesCount,
        notesWeekCount,
        aiQueriesCount,
        aiQueriesTodayCount,
        streak,
        connectionsCount,
        connectionsWeekCount
      );

      // 2. Fetch Upcoming Tasks
      const tasksRes = await safeQuery(
        "SELECT * FROM tasks WHERE user_id = ? AND status = 'pending' ORDER BY due_date ASC LIMIT 4",
        [userId]
      );
      const upcomingTasks = tasksRes.rows.map((t: any) => {
        const d = new Date(t.due_date);
        return {
          id: t.id,
          title: t.title,
          date: isNaN(d.getTime()) ? '' : `${d.toLocaleString('default', { month: 'short' })} ${d.getDate()}`,
          color: t.priority === 'high' ? 'bg-red-500' : t.priority === 'medium' ? 'bg-amber-500' : 'bg-emerald-500'
        };
      });

      // 3. Fetch Pinned Resources
      const notesRes = await safeQuery(
        "SELECT id, title, content, created_at FROM notes WHERE author_id = ? ORDER BY created_at DESC LIMIT 4",
        [userId]
      );
      const pinnedResources = notesRes.rows.map((n: any) => {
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

      // 4. Fetch/Generate AI Suggestions
      const suggestionsRes = await safeQuery(
        "SELECT * FROM ai_suggestions WHERE user_id = ? ORDER BY created_at DESC LIMIT 3",
        [userId]
      );

      let aiSuggestions = suggestionsRes.rows.map((s: any) => ({
        id: s.id,
        title: s.title,
        reason: s.reason,
        icon: s.icon,
        action: s.action,
        path: s.path
      }));

      if (aiSuggestions.length === 0) {
        const dynamicSuggestions: any[] = [];

        // Check tasks due within 3 days
        const threeDaysFromNow = new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString();
        const dueTasksRes = await safeQuery(
          "SELECT title, due_date FROM tasks WHERE user_id = ? AND status = 'pending' AND due_date <= ? ORDER BY due_date ASC LIMIT 1",
          [userId, threeDaysFromNow]
        );
        if (dueTasksRes.rows.length > 0) {
          const task = dueTasksRes.rows[0];
          dynamicSuggestions.push({
            id: 'sugg-task',
            title: `Review "${task.title}"`,
            reason: 'This task is due soon. Focus on this to stay on track.',
            icon: 'Zap',
            action: 'Go to Planner',
            path: '/app/planner'
          });
        }

        // Check notes without flashcards
        const noteWithoutFlashcardsRes = await safeQuery(
          `SELECT n.id, n.title
           FROM notes n
           LEFT JOIN flashcards f ON n.id = f.note_id AND f.user_id = n.author_id
           WHERE n.author_id = ? AND f.id IS NULL
           LIMIT 1`,
          [userId]
        );
        if (noteWithoutFlashcardsRes.rows.length > 0) {
          const note = noteWithoutFlashcardsRes.rows[0];
          dynamicSuggestions.push({
            id: 'sugg-note',
            title: `Generate Flashcards for "${note.title}"`,
            reason: 'Create active recall flashcards to lock in key concepts.',
            icon: 'BookOpen',
            action: 'Open Notes',
            path: '/app/notes'
          });
        }

        // Check peer connections count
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

