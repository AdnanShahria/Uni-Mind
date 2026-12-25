import { generateSalt, hashPassword } from './utils';
import { DEMO_NOTE_STUDIOS } from './demoStudios';

async function safeExec(db: any, sql: string, args: any[] = []): Promise<{ rows: any[]; rowsAffected?: number }> {
  try {
    const res = await db.execute({ sql, args });
    return { rows: res?.rows || [], rowsAffected: res?.rowsAffected || 0 };
  } catch (err) {
    console.warn('[demoSeed] skipped statement:', (err as any)?.message || err);
    return { rows: [], rowsAffected: 0 };
  }
}

/**
 * Worker-safe, fully idempotent full-app demo data seeder.
 * Populates every single page and tab in Uni-Mind v2.0 with realistic academic data.
 * Safe to run repeatedly on both local SQLite and remote Cloudflare Turso DBs.
 */
export async function seedFullDemoWorkspace(
  db: any,
  userId: string,
  userEmail: string
): Promise<{ seededCounts: Record<string, number> }> {
  const counts: Record<string, number> = {};
  const addCount = (key: string, delta: number) => {
    counts[key] = (counts[key] || 0) + (delta > 0 ? delta : 0);
  };

  const now = Date.now();
  const isoDaysAgo = (days: number, hour = 14) => {
    const d = new Date(now - days * 86400000);
    d.setUTCHours(hour, 0, 0, 0);
    return d.toISOString();
  };
  const isoDaysAhead = (days: number, hour = 18) => {
    const d = new Date(now + days * 86400000);
    d.setUTCHours(hour, 0, 0, 0);
    return d.toISOString();
  };
  const isoTodayAt = (hour: number, min = 0) => {
    const d = new Date(now);
    d.setHours(hour, min, 0, 0);
    return d.toISOString();
  };

  // Collect statements into batches so remote Turso executes everything in <= 4 HTTP subrequests
  type QueuedStmt = { bucket: string; sql: string; args: any[] };
  const flushBatch = async (queue: QueuedStmt[]) => {
    if (queue.length === 0) return;
    const stmts = queue.map((q) => ({ sql: q.sql, args: q.args }));
    if (typeof db.batch === 'function') {
      try {
        const results = await db.batch(stmts);
        results.forEach((r: any, idx: number) => {
          addCount(queue[idx].bucket, Number(r?.rowsAffected || 0));
        });
        return;
      } catch (err) {
        console.warn('[demoSeed] batch fallback to sequential:', (err as any)?.message || err);
      }
    }
    for (const q of queue) {
      const res = await safeExec(db, q.sql, q.args);
      addCount(q.bucket, res.rowsAffected || 0);
    }
  };

  let activeQueue: QueuedStmt[] = [];
  const seed = async (bucket: string, sql: string, args: any[]) => {
    activeQueue.push({ bucket, sql, args });
  };

  // ── 1. Peer Scholars (users) ───────────────────────────────────────────────
  const peerSalt = generateSalt();
  const peerHash = `${peerSalt}:${await hashPassword('Peer@1234', peerSalt)}`;

  const peers = [
    {
      id: 'demo-peer-001',
      email: 'nusrat@du.ac.bd',
      name: 'Nusrat Jahan',
      institution: 'University of Dhaka (DU) | Location: Dhaka, Bangladesh',
      district: 'Dhaka',
      country: 'Bangladesh',
      major: 'Computer Science & Engineering',
      session: '2020-2021',
      role: 'Professor',
      bio: 'Faculty lecturer researching distributed systems & formal verification.',
      avatar_url: 'https://api.dicebear.com/7.x/initials/svg?seed=NJ&backgroundColor=8b5cf6',
      knowledge_score: 2140,
      study_streak: 19,
      verified_educator: 1,
      badges: ['Verified Educator', 'Top Contributor', 'Research Mentor'],
    },
    {
      id: 'demo-peer-002',
      email: 'tanvir@sust.edu',
      name: 'Tanvir Ahmed',
      institution: 'Shahjalal University of Science & Technology (SUST) | Location: Sylhet, Bangladesh',
      district: 'Sylhet',
      country: 'Bangladesh',
      major: 'Computer Science & Engineering',
      session: '2021-2022',
      role: 'Graduate / PhD',
      bio: 'Competitive programmer & ML researcher focused on graph neural networks.',
      avatar_url: 'https://api.dicebear.com/7.x/initials/svg?seed=TA&backgroundColor=10b981',
      knowledge_score: 1860,
      study_streak: 16,
      verified_educator: 0,
      badges: ['Graph Master', '14-Day Streak', 'Top Reviewer'],
    },
    {
      id: 'demo-peer-003',
      email: 'elena@mit.edu',
      name: 'Elena Vance',
      institution: 'Massachusetts Institute of Technology (MIT) | Location: Cambridge, USA',
      district: 'Cambridge',
      country: 'USA',
      major: 'Electrical & Electronic Engineering',
      session: '2022-2023',
      role: 'Researcher',
      bio: 'Hardware-software co-design and RISC-V pipeline architectures.',
      avatar_url: 'https://api.dicebear.com/7.x/initials/svg?seed=EV&backgroundColor=0ea5e9',
      knowledge_score: 1710,
      study_streak: 12,
      verified_educator: 1,
      badges: ['Verified Educator', 'Hardware Lead', 'Note Architect'],
    },
    {
      id: 'demo-peer-004',
      email: 'rafi@buet.ac.bd',
      name: 'Rafiul Islam',
      institution: 'Bangladesh University of Engineering and Technology (BUET) | Location: Dhaka, Bangladesh',
      district: 'Dhaka',
      country: 'Bangladesh',
      major: 'Computer Science & Engineering',
      session: '2021-2022',
      role: 'Undergraduate',
      bio: 'OS enthusiast, Rust developer, and finals exam note curator.',
      avatar_url: 'https://api.dicebear.com/7.x/initials/svg?seed=RI&backgroundColor=f59e0b',
      knowledge_score: 1490,
      study_streak: 10,
      verified_educator: 0,
      badges: ['Systems Builder', 'Early Scholar'],
    },
    {
      id: 'demo-peer-005',
      email: 'maya@stanford.edu',
      name: 'Maya Patel',
      institution: 'Stanford University (SU) | Location: California, USA',
      district: 'Palo Alto',
      country: 'USA',
      major: 'Mathematics',
      session: '2022-2023',
      role: 'Graduate / PhD',
      bio: 'Applied linear algebra, convex optimization, and LLM interpretability.',
      avatar_url: 'https://api.dicebear.com/7.x/initials/svg?seed=MP&backgroundColor=ec4899',
      knowledge_score: 1620,
      study_streak: 15,
      verified_educator: 0,
      badges: ['Math Olympiad', '14-Day Streak'],
    },
  ];

  for (const p of peers) {
    await seed(
      'users',
      `INSERT OR IGNORE INTO users (
        id, email, password_hash, name, institution, district, country, major, session, role,
        bio, avatar_url, knowledge_score, study_streak, verified_educator, badges, status, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'active', ?)`,
      [
        p.id, p.email, peerHash, p.name, p.institution, p.district, p.country, p.major, p.session, p.role,
        p.bio, p.avatar_url, p.knowledge_score, p.study_streak, p.verified_educator, JSON.stringify(p.badges),
        isoDaysAgo(30),
      ]
    );
  }

  // Flush Batch 1: Peer users, then resolve their actual IDs in ONE SELECT subrequest
  await flushBatch(activeQueue);
  activeQueue = [];

  const peerEmails = peers.map((p) => p.email);
  const placeholders = peerEmails.map(() => '?').join(',');
  const lookupRes = await safeExec(
    db,
    `SELECT id, email FROM users WHERE email IN (${placeholders})`,
    peerEmails
  );
  const emailToId = new Map<string, string>();
  for (const row of lookupRes.rows || []) {
    if (row?.email && row?.id) emailToId.set(String(row.email).toLowerCase(), String(row.id));
  }
  const peerIds = peers.map((p) => emailToId.get(p.email.toLowerCase()) || p.id);
  const [p1, p2, p3, p4, p5] = peerIds;

  // ── 2. Connections (Following feed & followers) ────────────────────────────
  for (const friendId of [p1, p2, p4]) {
    if (friendId && friendId !== userId) {
      await seed(
        'connections',
        `INSERT OR IGNORE INTO connections (id, user_id, friend_id, status, created_at)
         VALUES (?, ?, ?, 'accepted', ?)`,
        [`demo-conn-${userId.slice(0, 8)}-${friendId.slice(-6)}`, userId, friendId, isoDaysAgo(5)]
      );
    }
  }

  // ── 3. Communities & Members ───────────────────────────────────────────────
  const communities = [
    {
      id: 'demo-comm-01',
      name: 'BUET CSE Core Hub',
      type: 'Department',
      description: 'Verified lecture archives, past papers, OS & Algorithms discussions, and term final prep.',
      icon: '💻',
      uni_name: 'BUET',
      sessions: '2021-2022, 2022-2023',
      is_verified: 1,
    },
    {
      id: 'demo-comm-02',
      name: 'AI & Systems Research Lab',
      type: 'Research Group',
      description: 'Weekly paper reading group covering LLM reasoning, compilers, and distributed consensus.',
      icon: '🔬',
      uni_name: 'Global',
      sessions: 'All Sessions',
      is_verified: 1,
    },
    {
      id: 'demo-comm-03',
      name: 'CSE 2021-22 Batch',
      type: 'Batch',
      description: 'Class announcements, lab deadlines, group project matchmaking, and shared study guides.',
      icon: '🎓',
      uni_name: 'BUET',
      sessions: '2021-2022',
      is_verified: 0,
    },
    {
      id: 'demo-comm-04',
      name: 'Competitive Algorithms Guild',
      type: 'Study Group',
      description: 'Daily dynamic programming drills, graph proofs, and ICPC mock contest editorials.',
      icon: '⚡',
      uni_name: 'SUST / DU / BUET',
      sessions: 'All Sessions',
      is_verified: 1,
    },
  ];

  for (const c of communities) {
    await seed(
      'communities',
      `INSERT OR IGNORE INTO communities (id, name, type, description, icon, created_by, visibility, uni_name, sessions, is_verified, created_at)
       VALUES (?, ?, ?, ?, ?, ?, 'public', ?, ?, ?, ?)`,
      [c.id, c.name, c.type, c.description, c.icon, userId, c.uni_name, c.sessions, c.is_verified, isoDaysAgo(20)]
    );
  }

  const memberships: [string, string, string, number][] = [
    ['demo-comm-01', userId, 'owner', 5],
    ['demo-comm-01', p1, 'admin', 4],
    ['demo-comm-01', p2, 'moderator', 3],
    ['demo-comm-01', p4, 'member', 1],
    ['demo-comm-02', userId, 'admin', 4],
    ['demo-comm-02', p3, 'owner', 5],
    ['demo-comm-02', p5, 'elder', 2],
    ['demo-comm-02', p1, 'moderator', 3],
    ['demo-comm-03', userId, 'owner', 5],
    ['demo-comm-03', p4, 'moderator', 3],
    ['demo-comm-04', userId, 'member', 1],
    ['demo-comm-04', p2, 'owner', 5],
    ['demo-comm-04', p5, 'member', 1],
  ];
  for (const [cid, uid, role, lvl] of memberships) {
    await seed(
      'community_members',
      `INSERT OR IGNORE INTO community_members (community_id, user_id, role, role_level, joined_at)
       VALUES (?, ?, ?, ?, ?)`,
      [cid, uid, role, lvl, isoDaysAgo(14)]
    );
  }

  // ── 4. Folders & Notes (Personal + Community) ──────────────────────────────
  const folders = [
    { id: 'demo-fld-os', uid: userId, cid: null, name: 'Operating Systems (CSE 301)', color: 'blue' },
    { id: 'demo-fld-dsa', uid: userId, cid: null, name: 'Algorithms & Graphs (CSE 207)', color: 'emerald' },
    { id: 'demo-fld-arch', uid: userId, cid: null, name: 'Computer Architecture (CSE 313)', color: 'purple' },
    { id: 'demo-fld-math', uid: userId, cid: null, name: 'Linear Algebra (MATH 245)', color: 'amber' },
    { id: 'demo-fld-comm1', uid: userId, cid: 'demo-comm-01', name: 'Verified Finals Archive', color: 'cyan' },
    { id: 'demo-fld-comm2', uid: userId, cid: 'demo-comm-02', name: 'Paper Reading Notes', color: 'rose' },
  ];
  for (const f of folders) {
    await seed(
      'folders',
      `INSERT OR IGNORE INTO folders (id, user_id, community_id, name, color, created_at)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [f.id, f.uid, f.cid, f.name, f.color, isoDaysAgo(10)]
    );
  }

  const notes = [
    {
      id: 'demo-note-01',
      fid: 'demo-fld-os',
      cid: null,
      title: 'Deadlocks & Banker’s Algorithm — Complete Guide',
      course: 'CSE 301',
      content: '<h2>Coffman Conditions</h2><p>Mutual exclusion, hold-and-wait, no preemption, and circular wait must all hold simultaneously for deadlock to occur.</p><h2>Banker’s Safe State</h2><p>Verify <code>Need[i] &lt;= Work</code> for every process to prove a safe execution sequence exists.</p>',
      summary: 'Deadlocks require all four Coffman conditions. Banker’s Algorithm simulates resource allocation to preserve a safe sequence before granting requests.',
      quality: 96,
      starred: 1,
      verified: 1,
      days: 1,
    },
    {
      id: 'demo-note-02',
      fid: 'demo-fld-dsa',
      cid: null,
      title: 'Shortest Paths: Dijkstra vs Bellman-Ford vs Floyd-Warshall',
      course: 'CSE 207',
      content: '<h2>Algorithm Selection</h2><ul><li><b>Dijkstra:</b> Non-negative weights, O((V+E) log V)</li><li><b>Bellman-Ford:</b> Negative weights &amp; cycle detection, O(VE)</li><li><b>Floyd-Warshall:</b> All-pairs shortest paths, O(V³)</li></ul>',
      summary: 'Choose Dijkstra for non-negative sparse graphs, Bellman-Ford when negative edges exist, and Floyd-Warshall for dense all-pairs queries.',
      quality: 93,
      starred: 1,
      verified: 1,
      days: 2,
    },
    {
      id: 'demo-note-03',
      fid: 'demo-fld-arch',
      cid: null,
      title: '5-Stage RISC Pipeline & Hazard Resolution',
      course: 'CSE 313',
      content: '<h2>Stages</h2><p>IF → ID → EX → MEM → WB. Forwarding paths resolve ALU-to-ALU RAW hazards; load-use still requires a 1-cycle stall bubble unless scheduled away.</p>',
      summary: 'Data forwarding resolves most RAW hazards without stalling; load-use hazards still incur 1 cycle unless instructions are reordered.',
      quality: 90,
      starred: 0,
      verified: 0,
      days: 3,
    },
    {
      id: 'demo-note-04',
      fid: 'demo-fld-math',
      cid: null,
      title: 'Eigenvalues, Diagonalization & SVD Intuition',
      course: 'MATH 245',
      content: '<h2>Spectral Theorem</h2><p>Every real symmetric matrix is orthogonally diagonalizable: <code>A = QΛQᵀ</code>. Singular Value Decomposition generalizes this to rectangular matrices.</p>',
      summary: 'Symmetric real matrices yield orthogonal eigenvectors and real eigenvalues; SVD generalizes spectral factorization for ML & PCA.',
      quality: 89,
      starred: 1,
      verified: 0,
      days: 4,
    },
    {
      id: 'demo-note-05',
      fid: 'demo-fld-comm1',
      cid: 'demo-comm-01',
      title: 'Virtual Memory & Page Replacement Cheat-Sheet',
      course: 'CSE 301',
      content: '<h2>TLB &amp; Thrashing</h2><p>Compare FIFO (Belady’s anomaly), LRU (stack property), and Optimal (theoretical lower bound) on common reference strings.</p>',
      summary: 'Covers effective memory access time (EMAT), LRU vs Optimal page replacement, and working-set prevention of thrashing.',
      quality: 95,
      starred: 0,
      verified: 1,
      days: 5,
    },
    {
      id: 'demo-note-06',
      fid: 'demo-fld-comm2',
      cid: 'demo-comm-02',
      title: 'Attention Is All You Need — Annotated Summary',
      course: 'AI Lab',
      content: '<h2>Scaled Dot-Product Attention</h2><p><code>Attention(Q,K,V) = softmax(QKᵀ / √d_k) V</code> enables parallel sequence modeling and long-range dependency capture.</p>',
      summary: 'Transformers replace recurrence with multi-head self-attention, positional encodings, and parallelizable feed-forward layers.',
      quality: 94,
      starred: 1,
      verified: 1,
      days: 6,
    },
  ];

  for (const n of notes) {
    const studioPayload = JSON.stringify(DEMO_NOTE_STUDIOS[n.id] || DEMO_NOTE_STUDIOS['demo-note-01']);
    await seed(
      'notes',
      `INSERT OR IGNORE INTO notes (
        id, author_id, folder_id, community_id, title, course, content, ai_summary,
        is_ai_summarized, is_starred, visibility, studio_data, quality_score, is_verified, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1, ?, 'public', ?, ?, ?, ?)`,
      [n.id, userId, n.fid, n.cid, n.title, n.course, n.content, n.summary, n.starred, studioPayload, n.quality, n.verified, isoDaysAgo(n.days)]
    );
    // Upgrade existing demo notes in-place so judges always see full Mind Maps, Guides, Slides, Reports & Audio!
    await seed(
      'notes_upgraded',
      `UPDATE notes SET studio_data = ?, ai_summary = ?, is_ai_summarized = 1 WHERE id = ?`,
      [studioPayload, n.summary, n.id]
    );
  }

  // ── 5. SM-2 Flashcards ─────────────────────────────────────────────────────
  const flashcards = [
    ['demo-fc-01', 'demo-note-01', 'What are the 4 Coffman conditions required for deadlock?', 'Mutual Exclusion, Hold and Wait, No Preemption, and Circular Wait.', 'new', 2.5, 1, 0, -1],
    ['demo-fc-02', 'demo-note-01', 'How does Banker’s Algorithm avoid unsafe states?', 'It simulates granting resources and verifies at least one safe execution sequence where every process can finish.', 'learning', 2.4, 1, 1, 0],
    ['demo-fc-03', 'demo-note-02', 'Why does Dijkstra’s algorithm fail on negative edge weights?', 'Once a vertex is popped as finalized, Dijkstra assumes no later path can reduce its distance.', 'new', 2.5, 1, 0, -2],
    ['demo-fc-04', 'demo-note-02', 'What is the time complexity of Bellman-Ford?', 'O(V × E), plus one extra pass detects negative-weight cycles.', 'learning', 2.6, 2, 1, 0],
    ['demo-fc-05', 'demo-note-03', 'What causes a load-use data hazard in a 5-stage pipeline?', 'An instruction immediately reads the register loaded by the preceding lw before MEM completes.', 'new', 2.5, 1, 0, -1],
    ['demo-fc-06', 'demo-note-03', 'Which hazard type is caused by branch instructions?', 'Control hazard — mitigated via branch prediction, branch target buffers, or delayed branches.', 'mastered', 2.7, 6, 3, 5],
    ['demo-fc-07', 'demo-note-04', 'State the Spectral Theorem for real symmetric matrices.', 'Every real symmetric matrix A can be factored as A = QΛQᵀ with orthogonal Q and real eigenvalues Λ.', 'learning', 2.5, 3, 1, 0],
    ['demo-fc-08', 'demo-note-05', 'Which page replacement algorithm suffers from Belady’s anomaly?', 'FIFO — allocating more frames can counterintuitively increase page faults.', 'mastered', 2.8, 10, 4, 8],
    ['demo-fc-09', 'demo-note-06', 'Why divide QKᵀ by √d_k in scaled dot-product attention?', 'To keep dot-product variance near 1 so softmax does not saturate with vanishing gradients.', 'new', 2.5, 1, 0, 0],
    ['demo-fc-10', 'demo-note-05', 'What is thrashing in virtual memory systems?', 'When processes spend more time swapping pages between RAM and disk than executing instructions.', 'mastered', 2.6, 7, 3, 6],
  ] as const;

  for (const [id, noteId, q, a, status, ef, interval, reps, offsetDays] of flashcards) {
    const nextRev = offsetDays <= 0 ? isoDaysAgo(Math.abs(offsetDays)) : isoDaysAhead(offsetDays);
    await seed(
      'flashcards',
      `INSERT OR IGNORE INTO flashcards (
        id, note_id, user_id, question, answer, status, ease_factor, interval_days, repetitions, next_review_at, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [id, noteId, userId, q, a, status, ef, interval, reps, nextRev, isoDaysAgo(4)]
    );
  }

  // ── 6. Academic Feed Posts, Likes, Comments & Shares ───────────────────────
  const posts = [
    {
      id: 'demo-post-01', author: userId, cid: null, type: 'announcement',
      title: 'CSE 301 Operating Systems High-Yield Revision Thread',
      content: 'Uploaded the verified Banker’s Algorithm & Virtual Memory cheat-sheets along with 10 SM-2 flashcards. Try the Exam Prep Predictor before running the timed mock exam!',
      tags: ['CSE301', 'OperatingSystems', 'ExamPrep'], pinned: 1, days: 0,
    },
    {
      id: 'demo-post-02', author: p1, cid: 'demo-comm-01', type: 'text',
      title: 'Common Mistake in Deadlock Avoidance Proofs',
      content: 'Quick reminder: an unsafe state is NOT necessarily deadlocked — it only means the OS can no longer guarantee a deadlock-free sequence if every process demands max resources.',
      tags: ['CSE301', 'Theory', 'Tips'], pinned: 0, days: 1,
    },
    {
      id: 'demo-post-03', author: p2, cid: 'demo-comm-04', type: 'text',
      title: '0/1 Knapsack Space Optimization Trick O(nW) → O(W)',
      content: 'Iterate capacity backward from W down to wt[i] when using a 1D DP array so each item is only considered once. Saved me twice in timed contests!',
      tags: ['Algorithms', 'DynamicProgramming', 'ICPC'], pinned: 0, days: 1,
    },
    {
      id: 'demo-post-04', author: p3, cid: 'demo-comm-02', type: 'text',
      title: 'RISC-V Pipeline Hazard Visual Walkthrough',
      content: 'Forwarding from EX/MEM to EX cuts stalls by ~65% on integer benchmarks, while branch prediction accuracy above 92% keeps CPI close to 1.15.',
      tags: ['Architecture', 'RISCV', 'Systems'], pinned: 0, days: 2,
    },
    {
      id: 'demo-post-05', author: p4, cid: 'demo-comm-01', type: 'text',
      title: 'Anyone joining the 50-min Pomodoro Sprint tonight?',
      content: 'Spinning up the OS Deep Focus Room in Focus Studio at 9 PM. We are tackling LRU vs Optimal page replacement proofs together.',
      tags: ['StudyGroup', 'FocusStudio', 'CSE301'], pinned: 0, days: 2,
    },
    {
      id: 'demo-post-06', author: p5, cid: 'demo-comm-02', type: 'text',
      title: 'SVD Explained Geometrically in 3 Lines',
      content: 'Every matrix A = UΣVᵀ does three simple things: rotate/reflect (Vᵀ), stretch along orthogonal axes (Σ), and rotate/reflect again (U).',
      tags: ['LinearAlgebra', 'MachineLearning', 'MATH245'], pinned: 0, days: 3,
    },
    {
      id: 'demo-post-07', author: userId, cid: 'demo-comm-03', type: 'text',
      title: 'Group Project Milestone Checklist Updated',
      content: 'Added our literature review paper and weekly goals inside the Study Planner. Let’s lock the architecture diagram by Thursday.',
      tags: ['Batch21', 'Capstone', 'Research'], pinned: 0, days: 4,
    },
    {
      id: 'demo-post-08', author: p1, cid: null, type: 'text',
      title: 'Reading List: Modern Distributed Consensus Papers',
      content: 'If you are preparing for systems research: start with Paxos Made Simple, then Raft, then HotStuff for BFT intuition.',
      tags: ['DistributedSystems', 'Research', 'ReadingList'], pinned: 0, days: 5,
    },
  ];

  for (const p of posts) {
    await seed(
      'posts',
      `INSERT OR IGNORE INTO posts (id, author_id, community_id, title, content, type, tags, is_pinned, view_count, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [p.id, p.author, p.cid, p.title, p.content, p.type, JSON.stringify(p.tags), p.pinned, 45 + p.days * 18, isoDaysAgo(p.days)]
    );
  }

  // Likes, Comments & Shares (populates Settings -> My Likes / My Comments / My Shares)
  const likes: [string, string][] = [
    ['demo-post-01', p1], ['demo-post-01', p2], ['demo-post-01', p4],
    ['demo-post-02', userId], ['demo-post-03', userId], ['demo-post-04', userId],
    ['demo-post-06', userId], ['demo-post-02', p2], ['demo-post-03', p4],
  ];
  for (const [pid, uid] of likes) {
    await seed(
      'post_likes',
      'INSERT OR IGNORE INTO post_likes (post_id, user_id, created_at) VALUES (?, ?, ?)',
      [pid, uid, isoDaysAgo(1)]
    );
  }

  const comments: [string, string, string, string][] = [
    ['demo-cmt-01', 'demo-post-01', p1, 'Super clean summary — pinning this for the CSE 301 revision week!'],
    ['demo-cmt-02', 'demo-post-02', userId, 'Thank you! That unsafe vs deadlocked distinction shows up almost every final exam.'],
    ['demo-cmt-03', 'demo-post-03', userId, 'Backward iteration also works cleanly for bounded subset sum problems.'],
    ['demo-cmt-04', 'demo-post-04', p4, 'Do you have notes comparing 1-bit vs 2-bit saturating branch predictors?'],
    ['demo-cmt-05', 'demo-post-06', userId, 'Best geometric intuition for SVD — linking this to my MATH 245 folder.'],
  ];
  for (const [id, pid, uid, content] of comments) {
    await seed(
      'post_comments',
      'INSERT OR IGNORE INTO post_comments (id, post_id, author_id, content, created_at) VALUES (?, ?, ?, ?, ?)',
      [id, pid, uid, content, isoDaysAgo(1)]
    );
  }

  const shares: [string, string, string][] = [
    ['demo-shr-01', 'demo-post-02', userId],
    ['demo-shr-02', 'demo-post-06', userId],
  ];
  for (const [id, pid, uid] of shares) {
    await seed(
      'post_shares',
      'INSERT OR IGNORE INTO post_shares (id, post_id, user_id, share_note, created_at) VALUES (?, ?, ?, ?, ?)',
      [id, pid, uid, 'Sharing with my study circle for finals revision.', isoDaysAgo(1)]
    );
  }

  // ── 7. Community Events (Upcoming + Archived) ──────────────────────────────
  const events = [
    {
      id: 'demo-evt-01', cid: 'demo-comm-01', title: 'CSE 301 Finals Mock Exam & Q&A',
      desc: 'Live 90-minute timed mock exam covering Deadlocks, Scheduling, and Virtual Memory.',
      loc: 'ECE Building Room 304 / Online', type: 'exam', start: isoDaysAhead(2, 16), end: isoDaysAhead(2, 18), attendees: 42,
    },
    {
      id: 'demo-evt-02', cid: 'demo-comm-02', title: 'LLM Reasoning Paper Reading Seminar',
      desc: 'Deep-dive presentation on chain-of-thought verification and retrieval-augmented tutoring.',
      loc: 'Research Lab Seminar Hall', type: 'workshop', start: isoDaysAhead(5, 15), end: isoDaysAhead(5, 17), attendees: 28,
    },
    {
      id: 'demo-evt-03', cid: 'demo-comm-04', title: 'ICPC Warmup Contest #4 (Past)',
      desc: '5-problem team contest featuring graph flows, DP on trees, and segment trees.',
      loc: 'Online Judge Portal', type: 'contest', start: isoDaysAgo(4, 15), end: isoDaysAgo(4, 18), attendees: 64,
    },
    {
      id: 'demo-evt-04', cid: 'demo-comm-01', title: 'Git & Cloudflare Edge Workshop (Past)',
      desc: 'Hands-on session deploying serverless Turso-backed academic apps to the edge.',
      loc: 'Software Lab 2', type: 'workshop', start: isoDaysAgo(10, 14), end: isoDaysAgo(10, 16), attendees: 51,
    },
  ];
  for (const e of events) {
    await seed(
      'events',
      `INSERT OR IGNORE INTO events (id, user_id, community_id, title, description, location, event_type, attendees_count, start_time, end_time, color, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'blue', ?)`,
      [e.id, userId, e.cid, e.title, e.desc, e.loc, e.type, e.attendees, e.start, e.end, isoDaysAgo(12)]
    );
  }

  // ── 8. Exam Prep Archives ──────────────────────────────────────────────────
  const examPapers = [
    {
      id: 'demo-ep-os', code: 'CSE 301', title: 'Operating Systems Final Archive (2021–2025)', uni: 'BUET', year: '2025', sem: 'Level 3 Term 1',
      raw: 'Deadlocks Banker Algorithm Safe Sequence Virtual Memory LRU Optimal Page Replacement CPU Scheduling SRTF Round Robin Semaphores Dining Philosophers',
      analysis: {
        topicFrequency: [
          { topic: 'Deadlocks & Banker’s Algorithm', count: 6, percentage: 94, trend: 'up' },
          { topic: 'Virtual Memory & Page Replacement', count: 5, percentage: 86, trend: 'up' },
          { topic: 'CPU Scheduling (SRTF, RR)', count: 4, percentage: 75, trend: 'stable' },
          { topic: 'Semaphores & Synchronization', count: 4, percentage: 68, trend: 'stable' },
        ],
        predictions: [
          { topic: 'Deadlocks & Banker’s Algorithm', confidence: 95, priority: 'high', questionHint: 'Compute the Need matrix and determine whether a safe execution sequence exists.' },
          { topic: 'Virtual Memory & Page Replacement', confidence: 88, priority: 'high', questionHint: 'Compare FIFO, LRU, and Optimal page faults on a 12-page reference string.' },
          { topic: 'CPU Scheduling', confidence: 76, priority: 'medium', questionHint: 'Construct a Gantt chart for SRTF and calculate average waiting & turnaround time.' },
        ],
      },
    },
    {
      id: 'demo-ep-dsa', code: 'CSE 207', title: 'Data Structures & Algorithms Past Papers', uni: 'BUET', year: '2025', sem: 'Level 2 Term 2',
      raw: 'Dynamic Programming Knapsack LCS Shortest Path Dijkstra Bellman Ford Floyd Warshall AVL Tree Rotation Red Black Heap MST Kruskal Prim',
      analysis: {
        topicFrequency: [
          { topic: 'Dynamic Programming (LCS, Knapsack)', count: 6, percentage: 96, trend: 'up' },
          { topic: 'Shortest Paths (Dijkstra, Bellman-Ford)', count: 5, percentage: 87, trend: 'up' },
          { topic: 'Balanced Trees (AVL, Red-Black)', count: 4, percentage: 72, trend: 'stable' },
          { topic: 'Minimum Spanning Trees', count: 3, percentage: 61, trend: 'stable' },
        ],
        predictions: [
          { topic: 'Dynamic Programming', confidence: 96, priority: 'high', questionHint: 'Write the O(nW) recurrence for 0/1 Knapsack and reconstruct chosen items.' },
          { topic: 'Shortest Paths', confidence: 89, priority: 'high', questionHint: 'Prove why Dijkstra fails with negative edges and trace Bellman-Ford cycle detection.' },
        ],
      },
    },
    {
      id: 'demo-ep-arch', code: 'CSE 313', title: 'Computer Architecture Mid & Final Bank', uni: 'BUET', year: '2024', sem: 'Level 3 Term 1',
      raw: 'RISC Pipeline Hazard Forwarding Load Use Stall Branch Prediction Cache Mapping Direct Associative Write Back Virtual Address Translation',
      analysis: {
        topicFrequency: [
          { topic: 'Pipelining & Data Hazards', count: 5, percentage: 90, trend: 'up' },
          { topic: 'Cache Mapping & AMAT', count: 5, percentage: 84, trend: 'stable' },
          { topic: 'Branch Prediction', count: 3, percentage: 67, trend: 'up' },
        ],
        predictions: [
          { topic: 'Pipelining & Data Hazards', confidence: 91, priority: 'high', questionHint: 'Calculate pipeline speedup with load-use stalls and forwarding enabled.' },
          { topic: 'Cache Mapping & AMAT', confidence: 85, priority: 'high', questionHint: 'Compute tag, index, and offset bits for a 4-way set-associative cache.' },
        ],
      },
    },
    {
      id: 'demo-ep-math', code: 'MATH 245', title: 'Linear Algebra & Matrices Question Bank', uni: 'BUET', year: '2024', sem: 'Level 2 Term 1',
      raw: 'Eigenvalues Eigenvectors Diagonalization Spectral Theorem SVD Gram Schmidt Orthogonal Projection Vector Space Rank Nullity',
      analysis: {
        topicFrequency: [
          { topic: 'Eigenvalues & Diagonalization', count: 6, percentage: 92, trend: 'up' },
          { topic: 'SVD & Orthogonality', count: 4, percentage: 78, trend: 'up' },
          { topic: 'Rank-Nullity & Basis', count: 4, percentage: 70, trend: 'stable' },
        ],
        predictions: [
          { topic: 'Eigenvalues & Diagonalization', confidence: 93, priority: 'high', questionHint: 'Find eigenvalues, orthonormal eigenvectors, and orthogonal matrix P.' },
          { topic: 'SVD Decomposition', confidence: 80, priority: 'medium', questionHint: 'Compute the singular value decomposition of a 2×3 matrix.' },
        ],
      },
    },
  ];

  for (let i = 0; i < examPapers.length; i++) {
    const ep = examPapers[i];
    await seed(
      'exam_papers',
      `INSERT OR IGNORE INTO exam_papers (id, user_id, course_code, title, institution, year, semester, raw_text, analysis_json, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [ep.id, userId, ep.code, ep.title, ep.uni, ep.year, ep.sem, ep.raw, JSON.stringify(ep.analysis), isoDaysAgo(i + 2)]
    );
  }

  // ── 9. Quiz Attempts & 12-Week Study Sessions ──────────────────────────────
  const attempts = [
    ['demo-qa-01', 'CSE 301', 'Deadlocks', 3, 5, ['Banker’s Safe Sequence', 'Deadlock Recovery'], 1],
    ['demo-qa-02', 'CSE 207', 'Shortest Paths', 4, 5, ['Negative Cycle Detection'], 2],
    ['demo-qa-03', 'CSE 313', 'Pipelining', 2, 5, ['Load-Use Hazard', 'Branch Misprediction'], 3],
    ['demo-qa-04', 'MATH 245', 'Eigenvalues', 4, 5, ['SVD Intuition'], 5],
    ['demo-qa-05', 'CSE 301', 'Virtual Memory', 5, 5, [], 6],
    ['demo-qa-06', 'CSE 207', 'Dynamic Programming', 3, 5, ['Bitmask DP', 'Space Optimization'], 8],
  ] as const;

  for (const [id, code, topic, score, total, weak, days] of attempts) {
    await seed(
      'quiz_attempts',
      `INSERT OR IGNORE INTO quiz_attempts (id, user_id, course_code, topic, score, total_questions, weak_topics_json, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [id, userId, code, topic, score, total, JSON.stringify(weak), isoDaysAgo(days)]
    );
  }

  const sessions: [string, string, number, number][] = [
    ['demo-ss-01', 'OS Deep Focus Room', 50, 0],
    ['demo-ss-02', 'Finals War Room', 45, 1],
    ['demo-ss-03', 'Algorithms Arena', 60, 2],
    ['demo-ss-04', 'Linear Algebra Sprint', 30, 4],
    ['demo-ss-05', 'Silent Library Pod', 25, 7],
    ['demo-ss-06', 'OS Deep Focus Room', 50, 11],
    ['demo-ss-07', 'Global AI Paper Sprint', 40, 18],
    ['demo-ss-08', 'Finals War Room', 55, 25],
    ['demo-ss-09', 'Algorithms Arena', 45, 34],
    ['demo-ss-10', 'Silent Library Pod', 35, 43],
    ['demo-ss-11', 'Global AI Paper Sprint', 60, 56],
    ['demo-ss-12', 'OS Deep Focus Room', 40, 68],
  ];
  for (const [id, room, mins, days] of sessions) {
    await seed(
      'study_sessions',
      `INSERT OR IGNORE INTO study_sessions (id, user_id, room_name, duration_minutes, completed, xp_earned, created_at)
       VALUES (?, ?, ?, ?, 1, ?, ?)`,
      [id, userId, room, mins, mins * 2, isoDaysAgo(days, 19)]
    );
  }

  // ── 10. Study Planner (Long-Term Goals, Weekly Goals, Today + Upcoming Tasks)
  await seed(
    'long_term_goals',
    `INSERT OR IGNORE INTO long_term_goals (id, user_id, goal, progress, color, created_at)
     VALUES (?, ?, 'Achieve 3.85+ GPA in Level 3 Term 1 Finals', 62, 'from-blue-500 to-cyan-500', ?)`,
    ['demo-ltg-01', userId, isoDaysAgo(20)]
  );
  await seed(
    'long_term_goals',
    `INSERT OR IGNORE INTO long_term_goals (id, user_id, goal, progress, color, created_at)
     VALUES (?, ?, 'Publish First Peer-Reviewed Systems/AI Paper', 45, 'from-purple-500 to-pink-500', ?)`,
    ['demo-ltg-02', userId, isoDaysAgo(25)]
  );

  const weeklyGoals: [string, string, string, number, number, string][] = [
    ['demo-wg-01', 'demo-ltg-01', 'Master CSE 301 Deadlocks & Virtual Memory', 4, 3, 'from-blue-500 to-indigo-500'],
    ['demo-wg-02', 'demo-ltg-01', 'Solve 12 Graph & DP Past Exam Questions', 6, 4, 'from-emerald-500 to-teal-500'],
    ['demo-wg-03', 'demo-ltg-02', 'Finish Literature Review & Draft Methodology', 4, 2, 'from-purple-500 to-violet-500'],
  ];
  for (const [id, ltgId, goal, target, completed, color] of weeklyGoals) {
    await seed(
      'weekly_goals',
      `INSERT OR IGNORE INTO weekly_goals (id, user_id, long_term_goal_id, goal, progress, target_segments, completed_segments, color, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [id, userId, ltgId, goal, Math.round((completed / target) * 100), target, completed, color, isoDaysAgo(5)]
    );
  }

  const tasks: [string, string, string, string, string, string, string, number][] = [
    // 3 tasks due TODAY so TodaySchedule is rich immediately
    ['demo-task-01', 'demo-wg-01', 'demo-ltg-01', 'Review Banker’s Algorithm Safe-State Proofs', isoTodayAt(15, 0), 'completed', 'high', 1.5],
    ['demo-task-02', 'demo-wg-01', 'demo-ltg-01', 'Attempt CSE 301 Timed Mock Exam (5 MCQs)', isoTodayAt(18, 30), 'in_progress', 'high', 1.0],
    ['demo-task-03', 'demo-wg-02', 'demo-ltg-01', 'Clear Due SM-2 Flashcards in Analytics', isoTodayAt(21, 0), 'pending', 'medium', 0.5],
    // 4 upcoming tasks for Dashboard Upcoming & Planner calendar
    ['demo-task-04', 'demo-wg-02', 'demo-ltg-01', 'Trace Bellman-Ford Negative Cycle Example', isoDaysAhead(1, 17), 'pending', 'high', 1.5],
    ['demo-task-05', 'demo-wg-03', 'demo-ltg-02', 'Annotate 2 Transformer Interpretability Papers', isoDaysAhead(2, 16), 'pending', 'medium', 2.0],
    ['demo-task-06', 'demo-wg-01', 'demo-ltg-01', 'Compare LRU vs Optimal on 3 Exam Strings', isoDaysAhead(3, 19), 'pending', 'low', 1.0],
    ['demo-task-07', 'demo-wg-03', 'demo-ltg-02', 'Finalize Paper Writing Studio Abstract Draft', isoDaysAhead(4, 20), 'pending', 'high', 2.0],
  ];
  for (const [id, wgId, ltgId, title, due, status, priority, hrs] of tasks) {
    await seed(
      'tasks',
      `INSERT OR IGNORE INTO tasks (id, user_id, weekly_goal_id, long_term_goal_id, title, description, due_date, status, priority, estimated_hours, created_at)
       VALUES (?, ?, ?, ?, ?, 'Structured study block synced with your term roadmap.', ?, ?, ?, ?, ?)`,
      [id, userId, wgId, ltgId, title, due, status, priority, hrs, isoDaysAgo(2)]
    );
  }

  // ── 11. Research Lab (Papers + Collaborators) ──────────────────────────────
  const papers = [
    {
      id: 'demo-rp-01', title: 'Attention Is All You Need', authors: 'Vaswani et al.',
      journal: 'NeurIPS', year: '2017', citations: 128000, status: 'read',
      abstract: 'Introduces the Transformer architecture relying purely on self-attention mechanisms without recurrence or convolution.',
      url: 'https://arxiv.org/abs/1706.03762',
    },
    {
      id: 'demo-rp-02', title: 'Retrieval-Augmented Generation for Knowledge-Intensive NLP', authors: 'Lewis et al.',
      journal: 'NeurIPS', year: '2020', citations: 9400, status: 'reading',
      abstract: 'Combines parametric seq2seq generation with non-parametric dense document retrieval for grounded answers.',
      url: 'https://arxiv.org/abs/2005.11401',
    },
    {
      id: 'demo-rp-03', title: 'Syllabus-Grounded AI Tutoring on Edge Databases', authors: 'Adnan Shahria, Nusrat Jahan',
      journal: 'Uni-Mind Preprint', year: '2026', citations: 12, status: 'writing',
      abstract: 'Evaluates low-latency SM-2 spaced repetition paired with syllabus-aware past paper prediction across university cohorts.',
      url: 'https://uni-mind.pages.dev',
    },
    {
      id: 'demo-rp-04', title: 'FlashAttention: Fast and Memory-Efficient Exact Attention', authors: 'Dao et al.',
      journal: 'NeurIPS', year: '2022', citations: 4800, status: 'to_read',
      abstract: 'IO-aware exact attention algorithm that minimizes GPU HBM reads/writes using tiling.',
      url: 'https://arxiv.org/abs/2205.14135',
    },
  ];
  for (const r of papers) {
    await seed(
      'research_papers',
      `INSERT OR IGNORE INTO research_papers (id, user_id, title, authors, abstract, url, status, journal, year, citations, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [r.id, userId, r.title, r.authors, r.abstract, r.url, r.status, r.journal, r.year, r.citations, isoDaysAgo(6)]
    );
  }

  const collabs: [string, string, string, string, string][] = [
    ['demo-rc-01', 'Dr. Nusrat Jahan', 'Faculty Advisor', 'NJ', 'from-purple-500 to-indigo-500'],
    ['demo-rc-02', 'Tanvir Ahmed', 'ML Systems Co-Author', 'TA', 'from-emerald-500 to-teal-500'],
    ['demo-rc-03', 'Elena Vance', 'Hardware Benchmarks', 'EV', 'from-sky-500 to-cyan-500'],
  ];
  for (const [id, name, role, avatar, color] of collabs) {
    await seed(
      'research_collaborators',
      `INSERT OR IGNORE INTO research_collaborators (id, user_id, name, role, avatar, color, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [id, userId, name, role, avatar, color, isoDaysAgo(12)]
    );
  }

  // ── 12. Messages (Direct + Group Conversations) ────────────────────────────
  const convs: [string, string, string | null, string[]][] = [
    ['demo-conv-01', 'direct', null, [userId, p2]],
    ['demo-conv-02', 'direct', null, [userId, p1]],
    ['demo-conv-03', 'group', 'CSE 301 Finals War Room', [userId, p2, p4]],
  ];
  for (const [cid, type, name, members] of convs) {
    await seed(
      'conversations',
      'INSERT OR IGNORE INTO conversations (id, type, name, created_at, updated_at) VALUES (?, ?, ?, ?, ?)',
      [cid, type, name, isoDaysAgo(4), isoDaysAgo(0, 12)]
    );
    for (const m of members) {
      if (m) {
        await seed(
          'conversation_members',
          'INSERT OR IGNORE INTO conversation_members (conversation_id, user_id, joined_at) VALUES (?, ?, ?)',
          [cid, m, isoDaysAgo(4)]
        );
      }
    }
  }

  const msgs: [string, string, string, string, number, string][] = [
    ['demo-msg-01', 'demo-conv-01', p2, 'Hey! Did you push the Bellman-Ford negative cycle notes?', 2, '{}'],
    ['demo-msg-02', 'demo-conv-01', userId, 'Yep — uploaded with AI summary and 4 flashcards in Notes!', 1, '{"reactions":["🔥"]}'],
    ['demo-msg-03', 'demo-conv-01', p2, 'Awesome, checking it now before our Pomodoro sprint tonight.', 0, '{"reactions":["👍"]}'],
    ['demo-msg-04', 'demo-conv-02', p1, 'Great work structuring the CSE 301 past paper predictions.', 2, '{}'],
    ['demo-msg-05', 'demo-conv-02', userId, 'Thanks Dr. Nusrat! Would love your review on our preprint abstract.', 1, '{}'],
    ['demo-msg-06', 'demo-conv-02', p1, 'I will leave comments in the Research Studio tomorrow morning.', 0, '{"reactions":["✅"]}'],
    ['demo-msg-07', 'demo-conv-03', p4, 'Reminder: 50-min OS focus sprint starts at 9 PM!', 1, '{}'],
    ['demo-msg-08', 'demo-conv-03', p2, 'Count me in — bringing LRU trace problems.', 0, '{}'],
    ['demo-msg-09', 'demo-conv-03', userId, 'Join "OS Deep Focus Room" inside Focus Studio so we all earn XP!', 0, '{"reactions":["🚀"]}'],
  ];
  for (const [id, cid, sender, content, days, meta] of msgs) {
    await seed(
      'messages',
      `INSERT OR IGNORE INTO messages (id, conversation_id, sender_id, content, is_read, metadata, created_at)
       VALUES (?, ?, ?, ?, 0, ?, ?)`,
      [id, cid, sender, content, meta, isoDaysAgo(days, 11)]
    );
  }

  // ── 13. AI Tutor History, Prompts & Dashboard AI Suggestions ───────────────
  const prompts: [string, string, string, string, string][] = [
    ['demo-pr-01', 'Brain', 'Explain Deadlocks', 'Explain Banker’s Algorithm with a small safe-state matrix example.', 'text-purple-400'],
    ['demo-pr-02', 'Zap', 'Quiz Me on Graphs', 'Generate 5 tricky MCQ questions on Dijkstra vs Bellman-Ford with answers.', 'text-amber-400'],
    ['demo-pr-03', 'BookOpen', 'Summarize Paper', 'Summarize Retrieval-Augmented Generation (RAG) for university exam revision.', 'text-blue-400'],
    ['demo-pr-04', 'Code', 'Pipeline Hazards', 'Draw a Mermaid diagram showing a 5-stage RISC pipeline with forwarding.', 'text-emerald-400'],
  ];
  for (const [id, icon, label, prompt, color] of prompts) {
    await seed(
      'ai_prompts',
      'INSERT OR IGNORE INTO ai_prompts (id, icon, label, prompt, color, created_at) VALUES (?, ?, ?, ?, ?, ?)',
      [id, icon, label, prompt, color, isoDaysAgo(10)]
    );
  }

  await seed(
    'ai_conversations',
    'INSERT OR IGNORE INTO ai_conversations (id, user_id, title, created_at, updated_at) VALUES (?, ?, ?, ?, ?)',
    ['demo-aiconv-01', userId, 'Deadlocks & Banker’s Algorithm Review', isoDaysAgo(2), isoDaysAgo(2)]
  );
  await seed(
    'ai_conversations',
    'INSERT OR IGNORE INTO ai_conversations (id, user_id, title, created_at, updated_at) VALUES (?, ?, ?, ?, ?)',
    ['demo-aiconv-02', userId, 'Dijkstra vs Bellman-Ford Proof Intuition', isoDaysAgo(1), isoDaysAgo(1)]
  );

  const aiMsgs: [string, string, string, string][] = [
    ['demo-aimsg-01', 'demo-aiconv-01', 'user', 'What are the 4 Coffman conditions for deadlock?'],
    ['demo-aimsg-02', 'demo-aiconv-01', 'assistant', '### Four Coffman Conditions\n1. **Mutual Exclusion** — at least one non-shareable resource.\n2. **Hold and Wait** — holding one resource while waiting for another.\n3. **No Preemption** — resources cannot be forcibly reclaimed.\n4. **Circular Wait** — a cycle of processes waiting on each other.\n\nBreaking *any one* condition prevents deadlock!'],
    ['demo-aimsg-03', 'demo-aiconv-02', 'user', 'When should I use Bellman-Ford instead of Dijkstra?'],
    ['demo-aimsg-04', 'demo-aiconv-02', 'assistant', 'Use **Bellman-Ford** ($O(V \\cdot E)$) whenever the graph may contain **negative-weight edges** or when you need to **detect negative cycles**. For non-negative graphs, **Dijkstra** ($O((V+E)\\log V)$) is much faster.'],
  ];
  for (const [id, cid, role, content] of aiMsgs) {
    await seed(
      'ai_messages',
      'INSERT OR IGNORE INTO ai_messages (id, conversation_id, role, content, created_at) VALUES (?, ?, ?, ?, ?)',
      [id, cid, role, content, isoDaysAgo(1)]
    );
  }

  const suggestions: [string, string, string, string, string, string][] = [
    ['demo-sugg-01', 'Drill Weak Topic: Load-Use Hazards', 'Your last CSE 313 quiz scored 40% — practice with AI Tutor.', 'Zap', 'Practice', '/app/analytics'],
    ['demo-sugg-02', 'Run CSE 301 Mock Exam', '95% predicted probability on Deadlocks & Banker’s Algorithm.', 'BookOpen', 'Start Quiz', '/app/exam-prep'],
    ['demo-sugg-03', 'Review 4 Due Flashcards', 'Keep your SM-2 retention above 90% and claim +40 XP.', 'Users', 'Review Now', '/app/analytics'],
  ];
  for (const [id, title, reason, icon, action, path] of suggestions) {
    await seed(
      'ai_suggestions',
      'INSERT OR IGNORE INTO ai_suggestions (id, user_id, title, reason, icon, action, path, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
      [id, userId, title, reason, icon, action, path, isoDaysAgo(0)]
    );
  }

  // ── 14. Notifications ──────────────────────────────────────────────────────
  const notifs: [string, string, string, string, number][] = [
    ['demo-ntf-01', 'like', 'Dr. Nusrat liked your post', '“CSE 301 Operating Systems High-Yield Revision Thread” received a like.', 0],
    ['demo-ntf-02', 'comment', 'New comment on your thread', 'Dr. Nusrat commented: “Super clean summary — pinning this!”', 0],
    ['demo-ntf-03', 'announcement', 'Mock Exam Scheduled', 'CSE 301 Finals Mock Exam starts in 2 days.', 0],
    ['demo-ntf-04', 'connection', 'Tanvir Ahmed accepted your connection', 'You can now see Tanvir’s posts in your Following feed.', 1],
    ['demo-ntf-05', 'system', '14-Day Study Streak Unlocked!', 'You earned +50 bonus XP for consistent focus sessions.', 1],
  ];
  for (const [id, type, title, content, isRead] of notifs) {
    await seed(
      'notifications',
      'INSERT OR IGNORE INTO notifications (id, user_id, type, title, content, is_read, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [id, userId, type, title, content, isRead, isoDaysAgo(isRead)]
    );
  }

  // ── 15. Admin Center, Registry, Reports, Announcements & Audit Logs ────────
  const metaSeeds: [string, string, string, string, string][] = [
    ['demo-meta-u1', 'system@unimind.edu', 'institution', 'Bangladesh University of Engineering and Technology (BUET) | Location: Dhaka, Bangladesh', 'approved'],
    ['demo-meta-u2', 'system@unimind.edu', 'institution', 'University of Dhaka (DU) | Location: Dhaka, Bangladesh', 'approved'],
    ['demo-meta-u3', 'system@unimind.edu', 'institution', 'Shahjalal University of Science & Technology (SUST) | Location: Sylhet, Bangladesh', 'approved'],
    ['demo-meta-u4', 'system@unimind.edu', 'institution', 'Massachusetts Institute of Technology (MIT) | Location: Cambridge, USA', 'approved'],
    ['demo-meta-u5', 'system@unimind.edu', 'institution', 'Stanford University (SU) | Location: California, USA', 'approved'],
    ['demo-meta-m1', 'system@unimind.edu', 'major', 'Computer Science & Engineering', 'approved'],
    ['demo-meta-m2', 'system@unimind.edu', 'major', 'Electrical & Electronic Engineering', 'approved'],
    ['demo-meta-m3', 'system@unimind.edu', 'major', 'Mathematics', 'approved'],
    ['demo-meta-s1', 'system@unimind.edu', 'session', '2021-2022', 'approved'],
    ['demo-meta-s2', 'system@unimind.edu', 'session', '2022-2023', 'approved'],
    ['demo-meta-r1', 'system@unimind.edu', 'role', 'Undergraduate', 'approved'],
    ['demo-meta-r2', 'system@unimind.edu', 'role', 'Graduate / PhD', 'approved'],
    ['demo-meta-r3', 'system@unimind.edu', 'role', 'Researcher', 'approved'],
    ['demo-meta-r4', 'system@unimind.edu', 'role', 'Professor', 'approved'],
    // 3 PENDING requests for Admin Registry tab review
    ['demo-meta-p1', 'farhan@ruet.ac.bd', 'institution', 'Rajshahi University of Engineering & Technology (RUET) | Location: Rajshahi, Bangladesh', 'pending'],
    ['demo-meta-p2', 'sadia@bracu.ac.bd', 'major', 'Data Science & AI | University: BRAC University', 'pending'],
    ['demo-meta-p3', 'karim@kuet.ac.bd', 'session', '2025-2026 | University: KUET', 'pending'],
  ];
  for (const [id, email, type, newVal, status] of metaSeeds) {
    await seed(
      'metadata_requests',
      `INSERT OR IGNORE INTO metadata_requests (id, requester_email, request_type, action_type, old_value, new_value, status, created_at, updated_at)
       VALUES (?, ?, ?, 'add', NULL, ?, ?, ?, ?)`,
      [id, email, type, newVal, status, isoDaysAgo(1), isoDaysAgo(1)]
    );
  }

  const reports: [string, string, string, string, string, string, string][] = [
    ['demo-rep-01', p4, 'post', 'demo-post-05', 'External link advertising paid exam dump bundle', 'Suspected spam / academic integrity violation', 'pending'],
    ['demo-rep-02', p2, 'note', 'demo-note-03', 'Duplicate handout posted without course attribution', 'Duplicate or mislabeled resource', 'pending'],
    ['demo-rep-03', p1, 'comment', 'demo-cmt-04', 'Off-topic promotional comment under RISC-V thread', 'Promotional spam', 'resolved'],
  ];
  for (const [id, reporter, tType, tId, preview, reason, status] of reports) {
    await seed(
      'moderation_reports',
      `INSERT OR IGNORE INTO moderation_reports (id, reporter_id, target_type, target_id, target_preview, reason, status, resolution_note, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [id, reporter, tType, tId, preview, reason, status, status === 'resolved' ? 'Removed spam link & warned account.' : null, isoDaysAgo(status === 'resolved' ? 3 : 1)]
    );
  }

  await seed(
    'system_announcements',
    `INSERT OR IGNORE INTO system_announcements (id, title, message, severity, is_active, created_by, created_at)
     VALUES ('demo-ann-01', 'Finals Week AI Mode Live', 'Exam Prep Predictor, Timed Mock Exams, and SM-2 Flashcards are now live across all courses!', 'info', 1, ?, ?)`,
    [userId, isoDaysAgo(0)]
  );
  await seed(
    'system_announcements',
    `INSERT OR IGNORE INTO system_announcements (id, title, message, severity, is_active, created_by, created_at)
     VALUES ('demo-ann-02', 'Double XP Focus Sprint', 'Complete a 25+ minute session inside Focus Studio today to earn 2× Knowledge XP.', 'success', 1, ?, ?)`,
    [userId, isoDaysAgo(1)]
  );

  const logs: [string, string, string, string, string][] = [
    ['demo-log-01', 'SEED_FULL_DEMO', 'system', 'workspace', 'Seeded full Uni-Mind v2.0 demo dataset across all pages & tabs'],
    ['demo-log-02', 'verify_note', 'note', 'demo-note-01', 'Verified CSE 301 Deadlocks guide (+50 XP)'],
    ['demo-log-03', 'approve_metadata', 'metadata_requests', 'demo-meta-u1', 'Approved BUET institution entry'],
    ['demo-log-04', 'resolve_report', 'moderation_reports', 'demo-rep-03', 'Removed promotional spam comment'],
    ['demo-log-05', 'publish_announcement', 'system_announcements', 'demo-ann-01', 'Broadcast Finals Week AI Mode banner'],
  ];
  for (let i = 0; i < logs.length; i++) {
    const [id, action, tType, tId, details] = logs[i];
    await seed(
      'admin_audit_logs',
      `INSERT OR IGNORE INTO admin_audit_logs (id, admin_id, admin_email, action, target_type, target_id, details, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [id, userId, userEmail, action, tType, tId, details, isoDaysAgo(i)]
    );
  }

  // ── 16. Settings (user_preferences + api_keys) ─────────────────────────────
  await seed(
    'user_preferences',
    `INSERT OR IGNORE INTO user_preferences (user_id, theme, font_size, accent_color, compact_mode, reduce_motion)
     VALUES (?, 'midnight-ocean', 'medium', 'blue', 0, 0)`,
    [userId]
  );
  await seed(
    'api_keys',
    `INSERT OR IGNORE INTO api_keys (id, user_id, name, key_value, created_at)
     VALUES ('demo-key-01', ?, 'Uni-Mind Demo CLI Key', ?, ?)`,
    [userId, `um_demo_${userId.slice(0, 8)}_a9f4c2e8`, isoDaysAgo(7)]
  );

  // Flush Batch 2: All parent + child workspace records in ONE batched subrequest
  // (split cleanly into parent entities first? SQLite deferred batch handles order within single tx!)
  const splitIdx = Math.ceil(activeQueue.length / 2);
  await flushBatch(activeQueue.slice(0, splitIdx));
  await flushBatch(activeQueue.slice(splitIdx));

  return { seededCounts: counts };
}
