import { generateUUID, requireAuth, jsonResponse, getJwtSecret, verifyToken } from '../utils';
import type { Env } from '../index';

function safeParseJson<T>(val: any, fallback: T): T {
  if (!val) return fallback;
  if (typeof val !== 'string') return val as T;
  try { return JSON.parse(val); } catch { return fallback; }
}

const STOP_WORDS = new Set([
  'the', 'and', 'for', 'that', 'with', 'from', 'this', 'are', 'using', 'into', 'which',
  'have', 'what', 'when', 'where', 'how', 'why', 'show', 'explain', 'compare', 'contrast',
  'calculate', 'determine', 'derive', 'prove', 'given', 'find', 'define', 'state', 'list',
  'between', 'their', 'about', 'each', 'such', 'than', 'then', 'does', 'will', 'would',
]);

const TOPIC_LIBRARY: { label: string; keywords: string[] }[] = [
  { label: 'Virtual Memory & Paging', keywords: ['virtual', 'memory', 'paging', 'tlb', 'eat', 'belady', 'lru', 'fifo', 'page', 'thrashing'] },
  { label: 'Deadlocks & Synchronization', keywords: ['deadlock', 'banker', 'coffman', 'mutex', 'semaphore', 'safe', 'starvation', 'lock'] },
  { label: 'CPU Scheduling', keywords: ['scheduling', 'round robin', 'gantt', 'sjf', 'mlfq', 'preemptive', 'turnaround'] },
  { label: 'File Systems & Storage', keywords: ['inode', 'file', 'block', 'indirect', 'disk', 'journaling', 'fat', 'directory'] },
  { label: 'Dynamic Programming', keywords: ['dp', 'dynamic', 'knapsack', 'memoization', 'recurrence', 'subproblem', 'lis', 'bitmask'] },
  { label: 'Shortest Paths & Graphs', keywords: ['dijkstra', 'bellman', 'floyd', 'graph', 'bfs', 'dfs', 'shortest', 'cycle'] },
  { label: 'Amortized Analysis', keywords: ['amortized', 'potential', 'accounting', 'aggregate', 'doubling'] },
  { label: 'Network Flow', keywords: ['flow', 'cut', 'ford', 'fulkerson', 'edmonds', 'karp', 'residual', 'capacity'] },
  { label: 'Pipelining & Hazards', keywords: ['pipeline', 'hazard', 'forwarding', 'stall', 'branch', 'predictor', 'mips', 'risc'] },
  { label: 'Cache Hierarchy & AMAT', keywords: ['cache', 'amat', 'miss', 'associativity', 'hit', 'sram', 'hbm', 'locality'] },
  { label: 'Dynamic Scheduling', keywords: ['tomasulo', 'reservation', 'scoreboard', 'ooo', 'reorder'] },
  { label: 'SVD & Matrix Factorization', keywords: ['svd', 'singular', 'factorization', 'rank', 'low-rank', 'qr', 'gram-schmidt'] },
  { label: 'Eigenvalues & Spectral Theory', keywords: ['eigenvalue', 'eigenvector', 'spectral', 'symmetric', 'orthogonal', 'diagonalization'] },
  { label: 'Attention & Transformers', keywords: ['attention', 'transformer', 'softmax', 'kv', 'query', 'flashattention'] },
];

function analyzeExamText(courseCode: string, title: string, rawText: string) {
  const lower = `${title} ${rawText}`.toLowerCase();
  const matched: { topic: string; count: number }[] = [];

  for (const entry of TOPIC_LIBRARY) {
    let score = 0;
    for (const kw of entry.keywords) {
      const escaped = kw.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const regex = new RegExp(`\\b${escaped}\\b`, 'gi');
      const hits = lower.match(regex);
      if (hits) score += hits.length;
    }
    if (score > 0) {
      matched.push({ topic: entry.label, count: score });
    }
  }

  // Fallback keyword extraction if no library topic matched
  if (matched.length === 0) {
    const words = lower.replace(/[^a-z0-9\s-]/g, ' ').split(/\s+/).filter((w) => w.length > 4 && !STOP_WORDS.has(w));
    const freq = new Map<string, number>();
    for (const w of words) freq.set(w, (freq.get(w) || 0) + 1);
    const top = Array.from(freq.entries()).sort((a, b) => b[1] - a[1]).slice(0, 4);
    for (const [w, c] of top) {
      matched.push({ topic: w.charAt(0).toUpperCase() + w.slice(1), count: c });
    }
  }

  matched.sort((a, b) => b.count - a.count);
  const topTopics = matched.slice(0, 6);
  const totalHits = topTopics.reduce((s, t) => s + t.count, 0) || 1;

  const topicFrequency = topTopics.map((t, idx) => {
    const weight = Math.round((t.count / totalHits) * 100);
    return {
      topic: t.topic,
      count: t.count,
      weight,
      priority: idx < 2 || weight >= 24 ? 'high' : weight >= 14 ? 'medium' : 'low',
    };
  });

  const predictions = topicFrequency.slice(0, 4).map((tf, idx) => {
    const prob = Math.max(58, Math.min(96, 94 - idx * 8));
    return `${courseCode}: Structured derivation or numerical trace on "${tf.topic}" (${prob}% probability)`;
  });

  const studyTips = [
    `Prioritize "${topicFrequency[0]?.topic || 'core theorems'}" first — it carries the highest historical weight (${topicFrequency[0]?.weight || 30}%).`,
    'Practice at least two timed numerical derivations without notes to simulate exam pressure.',
    'Turn each high-priority topic into 3–5 SM-2 flashcards for daily active recall.',
  ];

  return { topicFrequency, predictions, studyTips };
}

function buildMockQuestions(courseCode: string, topics: string[]) {
  const safeTopics = topics.length > 0 ? topics : [`${courseCode} Core Concepts`, 'Formal Proofs', 'Complexity Analysis', 'Applications', 'Edge Cases'];
  const list = [];
  for (let i = 0; i < 5; i++) {
    const topic = safeTopics[i % safeTopics.length];
    if (i === 0) {
      list.push({
        question: `[${courseCode}] Which principle is MOST critical when solving a timed exam problem on ${topic}?`,
        options: [
          'Skipping assumptions to save time',
          'Verifying preconditions, base cases, and invariants before deriving',
          'Memorizing final numbers without units',
          'Avoiding intermediate state tables',
        ],
        correctIndex: 1,
        topic,
        explanation: `Exam problems in ${topic} test formal rigor — stating preconditions and invariants prevents cascading errors.`,
      });
    } else if (i === 1) {
      list.push({
        question: `[${courseCode}] In analyzing ${topic}, which trade-off appears most frequently in university finals?`,
        options: [
          'Font size vs. page count',
          'Time/latency efficiency vs. space/memory overhead',
          'Keyboard layout vs. compiler speed',
          'Syntax highlighting vs. runtime',
        ],
        correctIndex: 1,
        topic,
        explanation: `Engineering trade-offs in ${topic} almost always balance compute/time cost against memory/resource usage.`,
      });
    } else if (i === 2) {
      list.push({
        question: `[${courseCode}] When encountering a boundary/worst-case input in ${topic}, the correct approach is to:`,
        options: [
          'Ignore the edge case entirely',
          'Assume average-case complexity still holds',
          'Trace the explicit worst-case bound and handle termination cleanly',
          'Replace the algorithm with random guessing',
        ],
        correctIndex: 2,
        topic,
        explanation: 'Graders explicitly probe boundary conditions (empty sets, negative weights, full tables, cache misses).',
      });
    } else if (i === 3) {
      list.push({
        question: `[${courseCode}] What is the fastest way to verify a computed numerical result for ${topic}?`,
        options: [
          'Unit check + sanity check against known lower/upper bounds',
          'Double-underline the answer without checking',
          'Guess a round integer',
          'Erase all scratch work',
        ],
        correctIndex: 0,
        topic,
        explanation: 'Dimensional/unit checks and bounding tests catch sign flips and off-by-one slips immediately.',
      });
    } else {
      list.push({
        question: `[${courseCode}] Which study method yields the highest long-term exam retention for ${topic}?`,
        options: [
          'Passively highlighting textbook lines three times',
          'Spaced active recall (SM-2) combined with closed-book problem traces',
          'Reading someone else’s summary once at 2 AM',
          'Watching lectures at 2x speed without practice',
        ],
        correctIndex: 1,
        topic,
        explanation: 'Active retrieval spaced over intervals strengthens recall pathways far better than passive rereading.',
      });
    }
  }
  return list;
}

export async function handleFeatureRoutes(
  url: URL,
  request: Request,
  db: any,
  env: Env
): Promise<Response | null> {
  // ── GET /api/announcements/active (Public/Authed) ──────────────────────────
  if (url.pathname === '/api/announcements/active' && request.method === 'GET') {
    const cacheHeaders = { "Cache-Control": "public, max-age=30, s-maxage=60" };
    if (!db) return jsonResponse({ success: true, data: [] }, 200, cacheHeaders);
    try {
      const res = await db.execute(
        "SELECT id, title, message, severity, target_institution, created_at FROM system_announcements WHERE is_active = 1 ORDER BY created_at DESC LIMIT 10"
      );
      return jsonResponse({ success: true, data: res.rows }, 200, cacheHeaders);
    } catch (err: any) {
      return jsonResponse({ error: err.message }, 500);
    }
  }

  // ── GET /api/search?q=... ──────────────────────────────────────────────────
  if (url.pathname === '/api/search' && request.method === 'GET') {
    const q = (url.searchParams.get('q') || '').trim();
    if (!q) {
      return jsonResponse({
        success: true,
        data: { notes: [], communities: [], people: [], exam_papers: [], research_papers: [] },
      });
    }

    let userId: string | null = null;
    try {
      const secret = getJwtSecret(env);
      const payload = await verifyToken(request, secret);
      userId = payload?.userId ? String(payload.userId) : null;
    } catch {
      userId = null;
    }

    if (!db) {
      return jsonResponse({
        success: true,
        data: { notes: [], communities: [], people: [], exam_papers: [], research_papers: [] },
      });
    }

    try {
      const pat = `%${q}%`;
      const [notesRes, commsRes, peopleRes, examsRes, researchRes] = await db.batch([
        {
          sql: userId
            ? `SELECT n.id, n.title, n.course, n.ai_summary, n.is_verified, n.visibility, f.name AS folder_name
               FROM notes n
               LEFT JOIN folders f ON n.folder_id = f.id
               WHERE (n.author_id = ? OR n.visibility = 'public' OR n.community_id IS NOT NULL)
                 AND (n.title LIKE ? OR n.course LIKE ? OR n.content LIKE ? OR n.ai_summary LIKE ?)
               LIMIT 10`
            : `SELECT n.id, n.title, n.course, n.ai_summary, n.is_verified, n.visibility, f.name AS folder_name
               FROM notes n
               LEFT JOIN folders f ON n.folder_id = f.id
               WHERE n.visibility = 'public'
                 AND (n.title LIKE ? OR n.course LIKE ? OR n.ai_summary LIKE ?)
               LIMIT 10`,
          args: userId ? [userId, pat, pat, pat, pat] : [pat, pat, pat],
        },
        {
          sql: `SELECT id, name, type, uni_name, icon, description, is_verified
                FROM communities
                WHERE name LIKE ? OR description LIKE ? OR uni_name LIKE ?
                LIMIT 10`,
          args: [pat, pat, pat],
        },
        {
          sql: `SELECT id, name, institution, major, role, avatar_url, knowledge_score, verified_educator
                FROM users
                WHERE name LIKE ? OR institution LIKE ? OR major LIKE ?
                LIMIT 10`,
          args: [pat, pat, pat],
        },
        userId
          ? {
              sql: `SELECT id, course_code, title, year, semester, institution
                    FROM exam_papers
                    WHERE user_id = ? AND (course_code LIKE ? OR title LIKE ? OR raw_text LIKE ?)
                    LIMIT 10`,
              args: [userId, pat, pat, pat],
            }
          : { sql: "SELECT 1 WHERE 0", args: [] },
        userId
          ? {
              sql: `SELECT id, title, authors, journal, year, status
                    FROM research_papers
                    WHERE user_id = ? AND (title LIKE ? OR authors LIKE ? OR abstract LIKE ?)
                    LIMIT 10`,
              args: [userId, pat, pat, pat],
            }
          : { sql: "SELECT 1 WHERE 0", args: [] },
      ]);

      return jsonResponse({
        success: true,
        data: {
          notes: notesRes?.rows || [],
          communities: commsRes?.rows || [],
          people: peopleRes?.rows || [],
          exam_papers: userId ? (examsRes?.rows || []) : [],
          research_papers: userId ? (researchRes?.rows || []) : [],
        },
      });
    } catch (err: any) {
      return jsonResponse({ error: err.message }, 500);
    }
  }

  // All remaining routes require JWT auth
  const communityBundleMatch = url.pathname.match(/^\/api\/communities\/([^/]+)\/bundle$/);
  const protectedPaths = [
    '/api/notifications/read-all',
    '/api/chat/conversations',
    '/api/chat/messages',
    '/api/exam-prep/',
    '/api/analytics/',
    '/api/flashcards/review',
    '/api/study-sessions',
    '/api/account/',
    '/api/reports',
    '/api/notes/bundle',
    '/api/communities/list',
    '/api/planner/bundle',
    '/api/settings/summary',
  ];
  const matchesProtected =
    Boolean(communityBundleMatch) ||
    protectedPaths.some((p) => url.pathname === p || url.pathname.startsWith(p));
  if (!matchesProtected) return null;

  let auth;
  try {
    auth = await requireAuth(request, env);
  } catch (err: any) {
    return jsonResponse({ error: err.message }, 500);
  }
  if (!auth) return jsonResponse({ error: "Unauthorized" }, 401);
  if (!db) return jsonResponse({ error: "Database unavailable" }, 503);

  const userId = auth.userId;

  try {
    // ── PUT /api/notifications/read-all ──────────────────────────────────────
    if (url.pathname === '/api/notifications/read-all' && request.method === 'PUT') {
      await db.execute({
        sql: "UPDATE notifications SET is_read = 1 WHERE user_id = ?",
        args: [userId],
      });
      return jsonResponse({ success: true });
    }

    // ── GET /api/chat/conversations ──────────────────────────────────────────
    if (url.pathname === '/api/chat/conversations' && request.method === 'GET') {
      const convRes = await db.execute({
        sql: `
          SELECT c.id, c.type, c.name, c.created_at, c.updated_at,
                 (SELECT m.content FROM messages m WHERE m.conversation_id = c.id ORDER BY m.created_at DESC LIMIT 1) AS last_message,
                 (SELECT m.created_at FROM messages m WHERE m.conversation_id = c.id ORDER BY m.created_at DESC LIMIT 1) AS last_message_at,
                 (SELECT COUNT(*) FROM messages m WHERE m.conversation_id = c.id AND m.sender_id != ? AND m.is_read = 0) AS unread_count
          FROM conversations c
          JOIN conversation_members cm ON cm.conversation_id = c.id
          WHERE cm.user_id = ?
          ORDER BY COALESCE(last_message_at, c.updated_at, c.created_at) DESC
        `,
        args: [userId, userId],
      });

      const convIds = convRes.rows.map((r: any) => r.id);
      const membersByConv = new Map<string, any[]>();
      if (convIds.length > 0) {
        const placeholders = convIds.map(() => '?').join(',');
        const memRes = await db.execute({
          sql: `SELECT cm.conversation_id, u.id, u.name, u.avatar_url, u.role, u.institution
                FROM conversation_members cm
                JOIN users u ON cm.user_id = u.id
                WHERE cm.conversation_id IN (${placeholders})`,
          args: convIds,
        });
        for (const m of memRes.rows) {
          const list = membersByConv.get(m.conversation_id) || [];
          list.push({
            id: m.id,
            name: m.name,
            avatar_url: m.avatar_url,
            role: m.role,
            institution: m.institution,
          });
          membersByConv.set(m.conversation_id, list);
        }
      }

      const data = convRes.rows.map((c: any) => {
        const members = membersByConv.get(c.id) || [];
        const other = members.find((m) => m.id !== userId) || members[0] || null;
        return {
          ...c,
          unread_count: Number(c.unread_count || 0),
          display_name: c.type === 'group' ? (c.name || 'Group Chat') : (other?.name || 'Scholar'),
          display_avatar: c.type === 'group' ? null : (other?.avatar_url || null),
          other_member: other,
          members,
        };
      });

      return jsonResponse({ success: true, data });
    }

    // ── GET /api/chat/messages?conversation_id=... ───────────────────────────
    if (url.pathname === '/api/chat/messages' && request.method === 'GET') {
      const convId = url.searchParams.get('conversation_id');
      if (!convId) return jsonResponse({ error: "conversation_id is required" }, 400);

      const [memberCheck, msgRes] = await db.batch([
        {
          sql: "SELECT 1 FROM conversation_members WHERE conversation_id = ? AND user_id = ?",
          args: [convId, userId],
        },
        {
          sql: `SELECT m.*, u.name AS sender_name, u.avatar_url AS sender_avatar_url
                FROM messages m
                LEFT JOIN users u ON m.sender_id = u.id
                WHERE m.conversation_id = ?
                  AND EXISTS (SELECT 1 FROM conversation_members WHERE conversation_id = ? AND user_id = ?)
                ORDER BY m.created_at ASC`,
          args: [convId, convId, userId],
        },
        {
          sql: `UPDATE messages
                SET is_read = 1
                WHERE conversation_id = ? AND sender_id != ? AND is_read = 0
                  AND EXISTS (SELECT 1 FROM conversation_members WHERE conversation_id = ? AND user_id = ?)`,
          args: [convId, userId, convId, userId],
        },
      ]);

      if (!memberCheck?.rows || memberCheck.rows.length === 0) {
        return jsonResponse({ error: "Forbidden: not a member of this conversation" }, 403);
      }

      return jsonResponse({ success: true, data: msgRes?.rows || [] });
    }

    // ── /api/exam-prep/papers ────────────────────────────────────────────────
    if (url.pathname === '/api/exam-prep/papers') {
      if (request.method === 'GET') {
        const res = await db.execute({
          sql: "SELECT * FROM exam_papers WHERE user_id = ? ORDER BY created_at DESC",
          args: [userId],
        });
        const data = res.rows.map((r: any) => ({
          ...r,
          analysis: safeParseJson(r.analysis_json, null),
        }));
        return jsonResponse({ success: true, data });
      }

      if (request.method === 'POST') {
        const body: any = await request.json();
        const course_code = String(body.course_code || '').trim().toUpperCase();
        const title = String(body.title || '').trim();
        const raw_text = String(body.raw_text || '').trim();
        if (!course_code || !title) {
          return jsonResponse({ error: "course_code and title are required" }, 400);
        }

        const id = generateUUID();
        const createdAt = new Date().toISOString();
        await db.execute({
          sql: `INSERT INTO exam_papers (id, user_id, course_code, title, institution, year, semester, raw_text, created_at)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          args: [
            id,
            userId,
            course_code,
            title,
            body.institution || null,
            body.year || String(new Date().getFullYear()),
            body.semester || null,
            raw_text,
            createdAt,
          ],
        });

        return jsonResponse({
          success: true,
          data: { id, user_id: userId, course_code, title, institution: body.institution || null, year: body.year || null, semester: body.semester || null, raw_text, created_at: createdAt },
        });
      }
    }

    // ── POST /api/exam-prep/analyze ──────────────────────────────────────────
    if (url.pathname === '/api/exam-prep/analyze' && request.method === 'POST') {
      const body: any = await request.json();
      let paperId = body.paper_id ? String(body.paper_id).trim() : '';
      let courseCode = String(body.course_code || 'COURSE').trim().toUpperCase();
      let title = String(body.title || 'Untitled Exam Paper').trim();
      let rawText = String(body.raw_text || '').trim();

      if (paperId) {
        const pRes = await db.execute({
          sql: "SELECT * FROM exam_papers WHERE id = ? AND user_id = ?",
          args: [paperId, userId],
        });
        if (pRes.rows.length === 0) return jsonResponse({ error: "Exam paper not found" }, 404);
        const row = pRes.rows[0];
        courseCode = row.course_code;
        title = row.title;
        rawText = row.raw_text || rawText;
      }

      const analysis = analyzeExamText(courseCode, title, rawText);
      const analysisJson = JSON.stringify(analysis);

      if (paperId) {
        await db.execute({
          sql: "UPDATE exam_papers SET analysis_json = ? WHERE id = ? AND user_id = ?",
          args: [analysisJson, paperId, userId],
        });
      } else {
        paperId = generateUUID();
        await db.execute({
          sql: `INSERT INTO exam_papers (id, user_id, course_code, title, institution, year, semester, raw_text, analysis_json, created_at)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          args: [
            paperId,
            userId,
            courseCode,
            title,
            body.institution || null,
            body.year || String(new Date().getFullYear()),
            body.semester || null,
            rawText,
            analysisJson,
            new Date().toISOString(),
          ],
        });
      }

      return jsonResponse({ success: true, data: { paper_id: paperId, course_code: courseCode, analysis } });
    }

    // ── POST /api/exam-prep/mock-exam ────────────────────────────────────────
    if (url.pathname === '/api/exam-prep/mock-exam' && request.method === 'POST') {
      const body: any = await request.json();
      let courseCode = String(body.course_code || 'COURSE').trim().toUpperCase();
      let topics: string[] = [];

      if (body.paper_id) {
        const pRes = await db.execute({
          sql: "SELECT * FROM exam_papers WHERE id = ? AND user_id = ?",
          args: [String(body.paper_id), userId],
        });
        if (pRes.rows.length > 0) {
          const row = pRes.rows[0];
          courseCode = row.course_code;
          const analysis = safeParseJson<any>(row.analysis_json, null);
          if (analysis?.topicFrequency) {
            topics = analysis.topicFrequency.map((t: any) => t.topic);
          } else {
            const generated = analyzeExamText(courseCode, row.title, row.raw_text || '');
            topics = generated.topicFrequency.map((t) => t.topic);
          }
        }
      } else if (Array.isArray(body.topics)) {
        topics = body.topics.map(String);
      }

      const questions = buildMockQuestions(courseCode, topics);
      return jsonResponse({ success: true, data: { course_code: courseCode, questions } });
    }

    // ── GET /api/analytics/mastery ───────────────────────────────────────────
    if (url.pathname === '/api/analytics/mastery' && request.method === 'GET') {
      const twelveWeeksAgo = new Date(Date.now() - 84 * 86400000).toISOString();
      const nowIso = new Date().toISOString();

      const [userRes, quizRes, sessionRes, cardsRes] = await db.batch([
        {
          sql: "SELECT id, name, knowledge_score, study_streak, badges FROM users WHERE id = ?",
          args: [userId],
        },
        {
          sql: "SELECT * FROM quiz_attempts WHERE user_id = ? ORDER BY created_at DESC",
          args: [userId],
        },
        {
          sql: "SELECT * FROM study_sessions WHERE user_id = ? AND created_at >= ? ORDER BY created_at ASC",
          args: [userId, twelveWeeksAgo],
        },
        {
          sql: "SELECT * FROM flashcards WHERE user_id = ? ORDER BY COALESCE(next_review_at, created_at) ASC",
          args: [userId],
        },
      ]);

      // Course mastery aggregation
      const courseMap = new Map<string, { course_code: string; score: number; total: number; attempts: number }>();
      const weakMap = new Map<string, { topic: string; course_code: string; misses: number; accuracy: number }>();

      for (const qa of quizRes.rows) {
        const cc = String(qa.course_code || 'GEN');
        const sc = Number(qa.score || 0);
        const tot = Math.max(1, Number(qa.total_questions || 1));
        const cur = courseMap.get(cc) || { course_code: cc, score: 0, total: 0, attempts: 0 };
        cur.score += sc;
        cur.total += tot;
        cur.attempts++;
        courseMap.set(cc, cur);

        const weakList = safeParseJson<string[]>(qa.weak_topics_json, []);
        for (const wt of weakList) {
          const key = `${cc}::${wt}`;
          const prev = weakMap.get(key) || { topic: wt, course_code: cc, misses: 0, accuracy: Math.round((sc / tot) * 100) };
          prev.misses++;
          prev.accuracy = Math.min(prev.accuracy, Math.round((sc / tot) * 100));
          weakMap.set(key, prev);
        }
      }

      const courseMastery = Array.from(courseMap.values())
        .map((c) => ({
          course_code: c.course_code,
          mastery: Math.round((c.score / c.total) * 100),
          attempts: c.attempts,
          total_questions: c.total,
        }))
        .sort((a, b) => a.mastery - b.mastery);

      const weakTopics = Array.from(weakMap.values())
        .sort((a, b) => a.accuracy - b.accuracy || b.misses - a.misses);

      // 12-week heatmap (84 days)
      const dayMinutes = new Map<string, number>();
      let totalStudyMinutes = 0;
      for (const ss of sessionRes.rows) {
        const day = String(ss.created_at || '').slice(0, 10);
        const mins = Number(ss.duration_minutes || 0);
        dayMinutes.set(day, (dayMinutes.get(day) || 0) + mins);
        totalStudyMinutes += mins;
      }

      const heatmap: { date: string; minutes: number; level: number }[] = [];
      for (let i = 83; i >= 0; i--) {
        const d = new Date(Date.now() - i * 86400000).toISOString().slice(0, 10);
        const mins = dayMinutes.get(d) || 0;
        const level = mins === 0 ? 0 : mins < 30 ? 1 : mins < 50 ? 2 : mins < 75 ? 3 : 4;
        heatmap.push({ date: d, minutes: mins, level });
      }

      // Flashcards SM-2 summary
      const allCards = cardsRes.rows || [];
      const dueCards = allCards.filter((c: any) => !c.next_review_at || c.next_review_at <= nowIso);
      const flashcardSummary = {
        total: allCards.length,
        due: dueCards.length,
        newCount: allCards.filter((c: any) => c.status === 'new').length,
        learningCount: allCards.filter((c: any) => c.status === 'learning').length,
        masteredCount: allCards.filter((c: any) => c.status === 'mastered').length,
      };

      const userRow = userRes.rows[0] || {};
      return jsonResponse({
        success: true,
        data: {
          xp: Number(userRow.knowledge_score || 0),
          study_streak: Number(userRow.study_streak || 0),
          badges: safeParseJson<string[]>(userRow.badges, []),
          totalStudyMinutes,
          courseMastery,
          weakTopics,
          heatmap,
          recentAttempts: quizRes.rows.slice(0, 10).map((r: any) => ({
            ...r,
            weak_topics: safeParseJson<string[]>(r.weak_topics_json, []),
          })),
          flashcardSummary,
          dueCards: dueCards.slice(0, 20),
        },
      });
    }

    // ── POST /api/analytics/quiz-attempt ─────────────────────────────────────
    if (url.pathname === '/api/analytics/quiz-attempt' && request.method === 'POST') {
      const body: any = await request.json();
      const course_code = String(body.course_code || 'GEN').trim().toUpperCase();
      const topic = body.topic ? String(body.topic).trim() : null;
      const score = Math.max(0, Math.floor(Number(body.score || 0)));
      const total_questions = Math.max(1, Math.floor(Number(body.total_questions || 5)));
      const weak_topics = Array.isArray(body.weak_topics) ? body.weak_topics : [];

      const id = generateUUID();
      const createdAt = new Date().toISOString();
      const xpEarned = 15 * score;

      await db.execute({
        sql: `INSERT INTO quiz_attempts (id, user_id, course_code, topic, score, total_questions, weak_topics_json, created_at)
              VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        args: [id, userId, course_code, topic, score, total_questions, JSON.stringify(weak_topics), createdAt],
      });

      if (xpEarned > 0) {
        await db.execute({
          sql: "UPDATE users SET knowledge_score = COALESCE(knowledge_score, 0) + ? WHERE id = ?",
          args: [xpEarned, userId],
        });
      }

      return jsonResponse({
        success: true,
        data: { id, course_code, topic, score, total_questions, weak_topics, xp_earned: xpEarned, created_at: createdAt },
      });
    }

    // ── POST /api/flashcards/review (Real SM-2 Algorithm) ────────────────────
    if (url.pathname === '/api/flashcards/review' && request.method === 'POST') {
      const body: any = await request.json();
      const id = String(body.id || '').trim();
      const quality = Number(body.quality);
      if (!id || ![0, 1, 2, 3, 4, 5].includes(quality)) {
        return jsonResponse({ error: "Flashcard id and valid quality (0|3|4|5) are required" }, 400);
      }

      const cardRes = await db.execute({
        sql: "SELECT * FROM flashcards WHERE id = ? AND user_id = ?",
        args: [id, userId],
      });
      if (cardRes.rows.length === 0) {
        return jsonResponse({ error: "Flashcard not found" }, 404);
      }
      const card = cardRes.rows[0];
      let easeFactor = Number(card.ease_factor || 2.5);
      let intervalDays = Number(card.interval_days || 1);
      let repetitions = Number(card.repetitions || 0);

      if (quality < 3) {
        repetitions = 0;
        intervalDays = 1;
      } else {
        if (repetitions === 0) intervalDays = 1;
        else if (repetitions === 1) intervalDays = 6;
        else intervalDays = Math.round(intervalDays * easeFactor);
        repetitions += 1;
      }

      easeFactor = Math.max(
        1.3,
        Number((easeFactor + (0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02))).toFixed(2))
      );

      const newStatus = repetitions >= 3 ? 'mastered' : repetitions === 0 ? 'learning' : 'learning';
      const nowIso = new Date().toISOString();
      const nextReviewAt = new Date(Date.now() + intervalDays * 86400000).toISOString();

      await db.execute({
        sql: `UPDATE flashcards
              SET status = ?, ease_factor = ?, interval_days = ?, repetitions = ?,
                  last_reviewed_at = ?, next_review_at = ?
              WHERE id = ? AND user_id = ?`,
        args: [newStatus, easeFactor, intervalDays, repetitions, nowIso, nextReviewAt, id, userId],
      });

      await db.execute({
        sql: "UPDATE users SET knowledge_score = COALESCE(knowledge_score, 0) + 10 WHERE id = ?",
        args: [userId],
      });

      return jsonResponse({
        success: true,
        data: {
          id,
          status: newStatus,
          ease_factor: easeFactor,
          interval_days: intervalDays,
          repetitions,
          last_reviewed_at: nowIso,
          next_review_at: nextReviewAt,
          xp_earned: 10,
        },
      });
    }

    // ── /api/study-sessions ──────────────────────────────────────────────────
    if (url.pathname === '/api/study-sessions') {
      if (request.method === 'GET') {
        const weekAgo = new Date(Date.now() - 7 * 86400000).toISOString();
        const [mineRes, roomsRes] = await db.batch([
          {
            sql: "SELECT * FROM study_sessions WHERE user_id = ? ORDER BY created_at DESC LIMIT 30",
            args: [userId],
          },
          {
            sql: `SELECT COALESCE(room_name, 'General Focus Room') AS room_name,
                         COUNT(DISTINCT user_id) AS scholars,
                         COUNT(*) AS sessions,
                         COALESCE(SUM(duration_minutes), 0) AS total_minutes
                  FROM study_sessions
                  WHERE created_at >= ?
                  GROUP BY COALESCE(room_name, 'General Focus Room')
                  ORDER BY total_minutes DESC
                  LIMIT 10`,
            args: [weekAgo],
          },
        ]);
        return jsonResponse({
          success: true,
          data: { sessions: mineRes?.rows || [], activeRooms: roomsRes?.rows || [] },
        });
      }

      if (request.method === 'POST') {
        const body: any = await request.json();
        const duration = Math.max(1, Math.min(480, Math.round(Number(body.duration_minutes || 25))));
        const room_name = body.room_name ? String(body.room_name).trim().slice(0, 80) : 'Deep Focus Room';
        const task_id = body.task_id ? String(body.task_id).trim() : null;
        const completed = body.completed === false ? 0 : 1;
        const xpEarned = completed ? duration * 2 : 0;

        // Check if user already logged a session today (to decide streak bump)
        const todayPrefix = new Date().toISOString().slice(0, 10);
        const todayCheck = await db.execute({
          sql: "SELECT COUNT(*) AS count FROM study_sessions WHERE user_id = ? AND created_at LIKE ?",
          args: [userId, `${todayPrefix}%`],
        });
        const firstToday = Number(todayCheck.rows[0]?.count || 0) === 0;

        const id = generateUUID();
        const createdAt = new Date().toISOString();
        await db.execute({
          sql: `INSERT INTO study_sessions (id, user_id, task_id, room_name, duration_minutes, completed, xp_earned, created_at)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
          args: [id, userId, task_id, room_name, duration, completed, xpEarned, createdAt],
        });

        if (completed) {
          if (firstToday) {
            await db.execute({
              sql: "UPDATE users SET knowledge_score = COALESCE(knowledge_score, 0) + ?, study_streak = COALESCE(study_streak, 0) + 1 WHERE id = ?",
              args: [xpEarned, userId],
            });
          } else {
            await db.execute({
              sql: "UPDATE users SET knowledge_score = COALESCE(knowledge_score, 0) + ? WHERE id = ?",
              args: [xpEarned, userId],
            });
          }
        }

        return jsonResponse({
          success: true,
          data: {
            id,
            user_id: userId,
            task_id,
            room_name,
            duration_minutes: duration,
            completed: Boolean(completed),
            xp_earned: xpEarned,
            streak_incremented: completed && firstToday,
            created_at: createdAt,
          },
        });
      }
    }

    // ── GET /api/account/export ──────────────────────────────────────────────
    if (url.pathname === '/api/account/export' && request.method === 'GET') {
      const [userRes, postsRes, notesRes, foldersRes, tasksRes, cardsRes, papersRes, quizzesRes, sessionsRes] = await Promise.all([
        db.execute({
          sql: `SELECT id, email, name, institution, district, country, major, session, role, bio,
                       avatar_url, cover_url, website_url, social_links, skills, interests,
                       knowledge_score, study_streak, badges, verified_educator, created_at
                FROM users WHERE id = ?`,
          args: [userId],
        }),
        db.execute({ sql: "SELECT * FROM posts WHERE author_id = ? ORDER BY created_at DESC", args: [userId] }),
        db.execute({ sql: "SELECT * FROM notes WHERE author_id = ? ORDER BY created_at DESC", args: [userId] }),
        db.execute({ sql: "SELECT * FROM folders WHERE user_id = ? ORDER BY created_at DESC", args: [userId] }),
        db.execute({ sql: "SELECT * FROM tasks WHERE user_id = ? ORDER BY created_at DESC", args: [userId] }),
        db.execute({ sql: "SELECT * FROM flashcards WHERE user_id = ? ORDER BY created_at DESC", args: [userId] }),
        db.execute({ sql: "SELECT * FROM research_papers WHERE user_id = ? ORDER BY created_at DESC", args: [userId] }),
        db.execute({ sql: "SELECT * FROM quiz_attempts WHERE user_id = ? ORDER BY created_at DESC", args: [userId] }),
        db.execute({ sql: "SELECT * FROM study_sessions WHERE user_id = ? ORDER BY created_at DESC", args: [userId] }),
      ]);

      return jsonResponse({
        success: true,
        exported_at: new Date().toISOString(),
        data: {
          profile: userRes.rows[0] || null,
          posts: postsRes.rows,
          notes: notesRes.rows,
          folders: foldersRes.rows,
          tasks: tasksRes.rows,
          flashcards: cardsRes.rows,
          research_papers: papersRes.rows,
          quiz_attempts: quizzesRes.rows,
          study_sessions: sessionsRes.rows,
        },
      });
    }

    // ── POST /api/account/reset ──────────────────────────────────────────────
    if (url.pathname === '/api/account/reset' && request.method === 'POST') {
      await db.execute({ sql: "DELETE FROM flashcards WHERE user_id = ?", args: [userId] });
      await db.execute({ sql: "DELETE FROM post_comments WHERE author_id = ?", args: [userId] });
      await db.execute({ sql: "DELETE FROM posts WHERE author_id = ?", args: [userId] });
      await db.execute({ sql: "DELETE FROM notes WHERE author_id = ?", args: [userId] });
      await db.execute({ sql: "DELETE FROM tasks WHERE user_id = ?", args: [userId] });
      return jsonResponse({ success: true, message: "Your account content has been reset." });
    }

    // ── GET /api/notes/bundle ────────────────────────────────────────────────
    if (url.pathname === '/api/notes/bundle' && request.method === 'GET') {
      const [foldersRes, personalNotesRes, communityNotesRes, communitiesRes] = await db.batch([
        {
          sql: "SELECT * FROM folders WHERE user_id = ? AND community_id IS NULL ORDER BY created_at DESC",
          args: [userId],
        },
        {
          sql: `SELECT id, author_id, folder_id, community_id, title, course, content, ai_summary,
                       is_ai_summarized, is_starred, quality_score, is_verified, visibility,
                       shared_link_token, studio_data, created_at, updated_at
                FROM notes
                WHERE author_id = ? AND community_id IS NULL
                ORDER BY created_at DESC`,
          args: [userId],
        },
        {
          sql: `SELECT id, author_id, folder_id, community_id, title, course, content, ai_summary,
                       is_ai_summarized, is_starred, quality_score, is_verified, visibility,
                       shared_link_token, studio_data, created_at, updated_at
                FROM notes
                WHERE community_id IN (SELECT community_id FROM community_members WHERE user_id = ?)
                ORDER BY created_at DESC`,
          args: [userId],
        },
        {
          sql: `SELECT id, name, icon, type
                FROM communities
                WHERE id IN (SELECT community_id FROM community_members WHERE user_id = ?)
                ORDER BY name ASC`,
          args: [userId],
        },
      ]);

      const personalNotes = personalNotesRes?.rows || [];
      const communityNotes = communityNotesRes?.rows || [];
      const seen = new Set<string>();
      const notes = [...personalNotes, ...communityNotes]
        .filter((n: any) => {
          const key = String(n.id);
          if (seen.has(key)) return false;
          seen.add(key);
          return true;
        })
        .sort((a: any, b: any) => {
          const ta = new Date(a.created_at || 0).getTime();
          const tb = new Date(b.created_at || 0).getTime();
          return (isNaN(tb) ? 0 : tb) - (isNaN(ta) ? 0 : ta);
        });

      return jsonResponse({
        success: true,
        data: {
          folders: foldersRes?.rows || [],
          notes,
          personalNotes,
          communityNotes,
          communities: communitiesRes?.rows || [],
        },
      });
    }

    // ── GET /api/communities/list ────────────────────────────────────────────
    if (url.pathname === '/api/communities/list' && request.method === 'GET') {
      const res = await db.execute({
        sql: `SELECT c.*,
                     (SELECT COUNT(*) FROM community_members cm WHERE cm.community_id = c.id) AS members_count,
                     (SELECT COUNT(*) FROM posts p WHERE p.community_id = c.id) AS posts_count,
                     (SELECT cm2.role FROM community_members cm2 WHERE cm2.community_id = c.id AND cm2.user_id = ? LIMIT 1) AS my_role
              FROM communities c
              ORDER BY c.created_at DESC`,
        args: [userId],
      });
      return jsonResponse({ success: true, data: res.rows || [] });
    }

    // ── GET /api/communities/:id/bundle ──────────────────────────────────────
    if (communityBundleMatch && request.method === 'GET') {
      const communityId = decodeURIComponent(communityBundleMatch[1]).trim();
      if (!communityId) return jsonResponse({ error: "Community id is required" }, 400);

      const [communityRes, memberRes, membersRes, postsRes] = await db.batch([
        {
          sql: "SELECT * FROM communities WHERE id = ?",
          args: [communityId],
        },
        {
          sql: "SELECT role, role_level, joined_at FROM community_members WHERE community_id = ? AND user_id = ?",
          args: [communityId, userId],
        },
        {
          sql: `SELECT cm.community_id, cm.user_id, cm.role, cm.role_level, cm.joined_at,
                       u.name, u.avatar_url, u.institution, u.major, u.role AS user_role, u.verified_educator
                FROM community_members cm
                JOIN users u ON cm.user_id = u.id
                WHERE cm.community_id = ?
                ORDER BY cm.role_level DESC, cm.joined_at ASC`,
          args: [communityId],
        },
        {
          sql: `SELECT p.*,
                       u.name AS author_name,
                       u.role AS author_role,
                       u.avatar_url AS author_avatar_url,
                       (SELECT COUNT(*) FROM post_likes pl WHERE pl.post_id = p.id) AS likes_count,
                       CASE WHEN EXISTS(SELECT 1 FROM post_likes pl2 WHERE pl2.post_id = p.id AND pl2.user_id = ?) THEN 1 ELSE 0 END AS is_liked,
                       (SELECT COUNT(*) FROM post_comments pc WHERE pc.post_id = p.id) AS comments_count,
                       (SELECT COUNT(*) FROM post_shares ps WHERE ps.post_id = p.id) AS shares_count
                FROM posts p
                LEFT JOIN users u ON p.author_id = u.id
                WHERE p.community_id = ?
                ORDER BY p.is_pinned DESC, p.created_at DESC
                LIMIT 50`,
          args: [userId, communityId],
        },
      ]);

      if (!communityRes?.rows || communityRes.rows.length === 0) {
        return jsonResponse({ error: "Community not found" }, 404);
      }

      return jsonResponse({
        success: true,
        data: {
          community: communityRes.rows[0],
          myRole: memberRes?.rows?.[0]?.role || null,
          members: membersRes?.rows || [],
          posts: postsRes?.rows || [],
        },
      });
    }

    // ── GET /api/planner/bundle ──────────────────────────────────────────────
    if (url.pathname === '/api/planner/bundle' && request.method === 'GET') {
      const [longTermRes, weeklyRes, tasksRes] = await db.batch([
        {
          sql: "SELECT * FROM long_term_goals WHERE user_id = ? ORDER BY created_at ASC",
          args: [userId],
        },
        {
          sql: "SELECT * FROM weekly_goals WHERE user_id = ? ORDER BY created_at ASC",
          args: [userId],
        },
        {
          sql: "SELECT * FROM tasks WHERE user_id = ? ORDER BY due_date ASC",
          args: [userId],
        },
      ]);

      return jsonResponse({
        success: true,
        data: {
          longTermGoals: longTermRes?.rows || [],
          weeklyGoals: weeklyRes?.rows || [],
          tasks: tasksRes?.rows || [],
        },
      });
    }

    // ── GET /api/settings/summary ────────────────────────────────────────────
    if (url.pathname === '/api/settings/summary' && request.method === 'GET') {
      const [profileRes, statsRes] = await db.batch([
        {
          sql: `SELECT id, email, name, institution, district, country, major, session, role, bio,
                       graduations, relationship_status, avatar_url, cover_url, website_url,
                       social_links, skills, interests, knowledge_score, study_streak, badges,
                       verified_educator, status, created_at
                FROM users
                WHERE id = ?`,
          args: [userId],
        },
        {
          sql: `SELECT
                  (SELECT COUNT(*) FROM posts WHERE author_id = ?) AS posts,
                  (SELECT COUNT(*) FROM post_likes WHERE user_id = ?) AS likes,
                  (SELECT COUNT(*) FROM post_comments WHERE author_id = ?) AS comments,
                  (SELECT COUNT(*) FROM post_shares WHERE user_id = ?) AS shares`,
          args: [userId, userId, userId, userId],
        },
      ]);

      const statsRow = statsRes?.rows?.[0] || {};
      return jsonResponse({
        success: true,
        data: {
          profile: profileRes?.rows?.[0] || null,
          stats: {
            posts: Number(statsRow.posts || 0),
            likes: Number(statsRow.likes || 0),
            comments: Number(statsRow.comments || 0),
            shares: Number(statsRow.shares || 0),
          },
        },
      });
    }

    // ── POST /api/reports ────────────────────────────────────────────────────
    if (url.pathname === '/api/reports' && request.method === 'POST') {
      const body: any = await request.json();
      const target_type = String(body.target_type || 'post').trim().toLowerCase();
      const target_id = String(body.target_id || '').trim();
      const target_preview = body.target_preview ? String(body.target_preview).slice(0, 200) : null;
      const reason = String(body.reason || '').trim().slice(0, 500);

      if (!target_id || !reason) {
        return jsonResponse({ error: "target_id and reason are required" }, 400);
      }

      const id = generateUUID();
      const createdAt = new Date().toISOString();
      await db.execute({
        sql: `INSERT INTO moderation_reports (id, reporter_id, target_type, target_id, target_preview, reason, status, created_at)
              VALUES (?, ?, ?, ?, ?, ?, 'pending', ?)`,
        args: [id, userId, target_type, target_id, target_preview, reason, createdAt],
      });

      return jsonResponse({
        success: true,
        data: { id, reporter_id: userId, target_type, target_id, target_preview, reason, status: 'pending', created_at: createdAt },
      });
    }

    return jsonResponse({ error: "Feature endpoint not found" }, 404);
  } catch (err: any) {
    console.error("Feature API error:", err);
    return jsonResponse({ error: err.message || "Internal Server Error" }, 500);
  }
}
