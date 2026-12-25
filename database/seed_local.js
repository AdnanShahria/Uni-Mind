'use strict';

const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

/**
 * Matches functions/_api-core/utils.ts hashPassword EXACTLY:
 * PBKDF2-HMAC-SHA256, 100000 iterations, 32-byte key (256 bits),
 * salt encoded as UTF-8 bytes of the hex salt string, stored as `${saltHex}:${hashHex}`.
 */
function makePasswordHash(password, fixedSalt) {
  const salt = fixedSalt || crypto.randomBytes(16).toString('hex');
  const hash = crypto.pbkdf2Sync(password, salt, 100000, 32, 'sha256').toString('hex');
  return `${salt}:${hash}`;
}

function isoDaysAgo(days, hourOffset = 10) {
  const d = new Date(Date.now() - days * 86400000);
  d.setUTCHours(hourOffset, 0, 0, 0);
  return d.toISOString();
}

function isoDaysAhead(days, hourOffset = 18) {
  const d = new Date(Date.now() + days * 86400000);
  d.setUTCHours(hourOffset, 0, 0, 0);
  return d.toISOString();
}

async function seedDatabase(exec) {
  const run = async (sql, args = []) => {
    const normalized = args.map((v) => {
      if (v === undefined) return null;
      if (typeof v === 'boolean') return v ? 1 : 0;
      return v;
    });
    return exec({ sql, args: normalized });
  };

  // ── 1. USERS ────────────────────────────────────────────────────────────────
  const adminHash = makePasswordHash('Admin@1234', 'a1b2c3d4e5f60718293a4b5c6d7e8f90');
  const scholarHash = makePasswordHash('Scholar@1234', 'b2c3d4e5f60718293a4b5c6d7e8f901a');
  const peerHash = makePasswordHash('Peer@1234', 'c3d4e5f60718293a4b5c6d7e8f901ab2');

  const users = [
    {
      id: 'user-admin-001',
      email: 'admin@unimind.edu',
      password_hash: adminHash,
      name: 'Dr. Rafiq Hasan',
      institution: 'Bangladesh University of Engineering and Technology (BUET) | Location: Dhaka, Bangladesh',
      district: 'Dhaka',
      country: 'Bangladesh',
      major: 'Computer Science & Engineering',
      session: '2018-2019',
      role: 'admin',
      bio: 'Platform Administrator & Faculty Advisor at BUET CSE. Championing open-access AI-assisted academic tooling.',
      skills: JSON.stringify(['Distributed Systems', 'Algorithms', 'Academic Governance', 'AI Systems']),
      interests: JSON.stringify(['Higher Education', 'Open Science', 'Peer Review']),
      followers_count: 142,
      following_count: 38,
      knowledge_score: 2450,
      study_streak: 21,
      badges: JSON.stringify(['Platform Architect', 'Verified Educator', '21-Day Streak', 'Top Reviewer']),
      status: 'active',
      verified_educator: 1,
      avatar_url: 'https://api.dicebear.com/7.x/initials/svg?seed=RH&backgroundColor=0ea5e9',
    },
    {
      id: 'user-scholar-001',
      email: 'adnan@unimind.edu',
      password_hash: scholarHash,
      name: 'Adnan Shahria',
      institution: 'Bangladesh University of Engineering and Technology (BUET) | Location: Dhaka, Bangladesh',
      district: 'Dhaka',
      country: 'Bangladesh',
      major: 'Computer Science & Engineering',
      session: '2021-2022',
      role: 'Undergraduate',
      bio: 'Final-year CSE scholar exploring systems programming, ML inference optimization, and collaborative note synthesis.',
      skills: JSON.stringify(['TypeScript', 'Rust', 'Operating Systems', 'Machine Learning', 'SQL']),
      interests: JSON.stringify(['Systems Design', 'Deep Learning', 'Open Source']),
      followers_count: 84,
      following_count: 52,
      knowledge_score: 1280,
      study_streak: 14,
      badges: JSON.stringify(['Exam Strategist', '14-Day Streak', 'Note Synthesizer', 'Active Peer']),
      status: 'active',
      verified_educator: 0,
      avatar_url: 'https://api.dicebear.com/7.x/initials/svg?seed=AS&backgroundColor=6366f1',
    },
    {
      id: 'user-peer-001',
      email: 'farhana.rahman@du.ac.bd',
      password_hash: peerHash,
      name: 'Farhana Rahman',
      institution: 'University of Dhaka (DU) | Location: Dhaka, Bangladesh',
      district: 'Dhaka',
      country: 'Bangladesh',
      major: 'Data Science & Statistics',
      session: '2021-2022',
      role: 'Undergraduate',
      bio: 'Statistical learning enthusiast and peer mentor for probability, Bayesian inference, and Python data pipelines.',
      skills: JSON.stringify(['Python', 'R', 'Bayesian Statistics', 'Linear Algebra']),
      interests: JSON.stringify(['Epidemiology Modeling', 'NLP']),
      followers_count: 61,
      following_count: 45,
      knowledge_score: 980,
      study_streak: 9,
      badges: JSON.stringify(['Data Mentor', 'Community Helper']),
      status: 'active',
      verified_educator: 0,
      avatar_url: 'https://api.dicebear.com/7.x/initials/svg?seed=FR&backgroundColor=ec4899',
    },
    {
      id: 'user-peer-002',
      email: 'tanvir.ahmed@sust.edu',
      password_hash: peerHash,
      name: 'Tanvir Ahmed',
      institution: 'Shahjalal University of Science and Technology (SUST) | Location: Sylhet, Bangladesh',
      district: 'Sylhet',
      country: 'Bangladesh',
      major: 'Software Engineering',
      session: '2020-2021',
      role: 'Graduate',
      bio: 'Competitive programmer turned compiler nerd. Sharing annotated DSA & OS study sheets for national contests.',
      skills: JSON.stringify(['C++', 'Compilers', 'Graph Theory', 'Dynamic Programming']),
      interests: JSON.stringify(['Formal Methods', 'WebAssembly']),
      followers_count: 112,
      following_count: 33,
      knowledge_score: 1640,
      study_streak: 18,
      badges: JSON.stringify(['Algorithm Ace', 'Verified Educator', '18-Day Streak']),
      status: 'active',
      verified_educator: 1,
      avatar_url: 'https://api.dicebear.com/7.x/initials/svg?seed=TA&backgroundColor=10b981',
    },
    {
      id: 'user-peer-003',
      email: 'maya.chen@mit.edu',
      password_hash: peerHash,
      name: 'Maya Chen',
      institution: 'Massachusetts Institute of Technology (MIT) | Location: Cambridge, USA',
      district: 'Middlesex',
      country: 'United States',
      major: 'Electrical Engineering & Computer Science',
      session: '2022-2023',
      role: 'Graduate',
      bio: 'Researching hardware-software co-design for sparse transformer accelerators and low-power edge inference.',
      skills: JSON.stringify(['Verilog', 'PyTorch', 'CUDA', 'Computer Architecture']),
      interests: JSON.stringify(['Edge AI', 'RISC-V']),
      followers_count: 175,
      following_count: 64,
      knowledge_score: 1920,
      study_streak: 16,
      badges: JSON.stringify(['Research Fellow', 'Top Contributor']),
      status: 'active',
      verified_educator: 1,
      avatar_url: 'https://api.dicebear.com/7.x/initials/svg?seed=MC&backgroundColor=f59e0b',
    },
    {
      id: 'user-peer-004',
      email: 'lucas.patel@stanford.edu',
      password_hash: peerHash,
      name: 'Lucas Patel',
      institution: 'Stanford University | Location: Stanford, USA',
      district: 'Santa Clara',
      country: 'United States',
      major: 'Artificial Intelligence',
      session: '2022-2023',
      role: 'Graduate',
      bio: 'Working on reinforcement learning alignment, evaluation harnesses, and multi-agent debate benchmarks.',
      skills: JSON.stringify(['JAX', 'RLHF', 'Distributed Training', 'Python']),
      interests: JSON.stringify(['AI Safety', 'Mechanistic Interpretability']),
      followers_count: 93,
      following_count: 58,
      knowledge_score: 1110,
      study_streak: 7,
      badges: JSON.stringify(['Paper Reader', 'Study Group Lead']),
      status: 'active',
      verified_educator: 0,
      avatar_url: 'https://api.dicebear.com/7.x/initials/svg?seed=LP&backgroundColor=8b5cf6',
    },
    {
      id: 'user-peer-005',
      email: 'nusrat.jahan@buet.ac.bd',
      password_hash: peerHash,
      name: 'Nusrat Jahan',
      institution: 'Bangladesh University of Engineering and Technology (BUET) | Location: Dhaka, Bangladesh',
      district: 'Dhaka',
      country: 'Bangladesh',
      major: 'Electrical & Electronic Engineering',
      session: '2021-2022',
      role: 'Undergraduate',
      bio: 'Focusing on DSP, VLSI design, and sustainable smart-grid power electronics.',
      skills: JSON.stringify(['MATLAB', 'DSP', 'Control Systems', 'VLSI']),
      interests: JSON.stringify(['Smart Grids', 'Embedded ML']),
      followers_count: 48,
      following_count: 41,
      knowledge_score: 760,
      study_streak: 5,
      badges: JSON.stringify(['Lab Leader']),
      status: 'active',
      verified_educator: 0,
      avatar_url: 'https://api.dicebear.com/7.x/initials/svg?seed=NJ&backgroundColor=14b8a6',
    },
  ];

  for (const u of users) {
    await run(
      `INSERT OR IGNORE INTO users (
        id, email, password_hash, name, institution, district, country, major, session, role,
        bio, skills, interests, followers_count, following_count, knowledge_score, study_streak,
        badges, status, verified_educator, avatar_url, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        u.id, u.email, u.password_hash, u.name, u.institution, u.district, u.country, u.major, u.session, u.role,
        u.bio, u.skills, u.interests, u.followers_count, u.following_count, u.knowledge_score, u.study_streak,
        u.badges, u.status, u.verified_educator, u.avatar_url, isoDaysAgo(45), isoDaysAgo(1),
      ]
    );
  }

  // User preferences
  for (const u of [users[0], users[1]]) {
    await run(
      `INSERT OR IGNORE INTO user_preferences (user_id, theme, font_size, accent_color, profile_visibility)
       VALUES (?, 'dark', 'medium', 'blue', 'public')`,
      [u.id]
    );
  }

  // ── 2. METADATA REQUESTS (APPROVED + 3 PENDING) ────────────────────────────
  const metadataSeeds = [
    // Approved institutions
    ['meta-inst-1', 'system@unimind.edu', 'institution', 'add', null, 'Bangladesh University of Engineering and Technology (BUET) | Location: Dhaka, Bangladesh', 'approved'],
    ['meta-inst-2', 'system@unimind.edu', 'institution', 'add', null, 'University of Dhaka (DU) | Location: Dhaka, Bangladesh', 'approved'],
    ['meta-inst-3', 'system@unimind.edu', 'institution', 'add', null, 'Shahjalal University of Science and Technology (SUST) | Location: Sylhet, Bangladesh', 'approved'],
    ['meta-inst-4', 'system@unimind.edu', 'institution', 'add', null, 'Massachusetts Institute of Technology (MIT) | Location: Cambridge, USA', 'approved'],
    ['meta-inst-5', 'system@unimind.edu', 'institution', 'add', null, 'Stanford University | Location: Stanford, USA', 'approved'],
    // Approved majors
    ['meta-maj-1', 'system@unimind.edu', 'major', 'add', null, 'Computer Science & Engineering', 'approved'],
    ['meta-maj-2', 'system@unimind.edu', 'major', 'add', null, 'Electrical & Electronic Engineering', 'approved'],
    ['meta-maj-3', 'system@unimind.edu', 'major', 'add', null, 'Software Engineering', 'approved'],
    ['meta-maj-4', 'system@unimind.edu', 'major', 'add', null, 'Data Science & Statistics', 'approved'],
    ['meta-maj-5', 'system@unimind.edu', 'major', 'add', null, 'Artificial Intelligence', 'approved'],
    // Approved sessions
    ['meta-ses-1', 'system@unimind.edu', 'session', 'add', null, '2020-2021', 'approved'],
    ['meta-ses-2', 'system@unimind.edu', 'session', 'add', null, '2021-2022', 'approved'],
    ['meta-ses-3', 'system@unimind.edu', 'session', 'add', null, '2022-2023', 'approved'],
    ['meta-ses-4', 'system@unimind.edu', 'session', 'add', null, '2023-2024', 'approved'],
    // Approved roles
    ['meta-rol-1', 'system@unimind.edu', 'role', 'add', null, 'Undergraduate', 'approved'],
    ['meta-rol-2', 'system@unimind.edu', 'role', 'add', null, 'Graduate', 'approved'],
    ['meta-rol-3', 'system@unimind.edu', 'role', 'add', null, 'Faculty / Educator', 'approved'],
    ['meta-rol-4', 'system@unimind.edu', 'role', 'add', null, 'Researcher', 'approved'],
    // 3 PENDING requests for Admin Registry review
    ['meta-pend-1', 'farhana.rahman@du.ac.bd', 'institution', 'add', null, 'North South University (NSU) | Location: Dhaka, Bangladesh', 'pending'],
    ['meta-pend-2', 'adnan@unimind.edu', 'major', 'add', null, 'Robotics & Autonomous Systems', 'pending'],
    ['meta-pend-3', 'nusrat.jahan@buet.ac.bd', 'session', 'add', null, '2024-2025', 'pending'],
  ];

  for (const m of metadataSeeds) {
    await run(
      `INSERT OR IGNORE INTO metadata_requests (id, requester_email, request_type, action_type, old_value, new_value, status, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [...m, isoDaysAgo(m[6] === 'pending' ? 2 : 30), isoDaysAgo(1)]
    );
  }

  // ── 3. COMMUNITIES & MEMBERS ────────────────────────────────────────────────
  const communities = [
    {
      id: 'comm-buet-cse',
      name: 'BUET CSE 21-22 Study Collective',
      type: 'department',
      description: 'Official collaborative hub for OS, Algorithms, Architecture, and Compiler Design notes & past-paper breakdowns.',
      icon: '💻',
      uni_name: 'Bangladesh University of Engineering and Technology (BUET)',
      sessions: '2021-2022',
      is_verified: 1,
      created_by: 'user-admin-001',
    },
    {
      id: 'comm-ml-research',
      name: 'Global AI & Systems Reading Group',
      type: 'research',
      description: 'Weekly paper critiques covering FlashAttention, MoE routing, speculative decoding, and RL alignment.',
      icon: '🧠',
      uni_name: 'Cross-University',
      sessions: 'All Sessions',
      is_verified: 1,
      created_by: 'user-peer-003',
    },
    {
      id: 'comm-dsa-arena',
      name: 'Algorithms & Competitive Prep',
      type: 'study_group',
      description: 'Master DP, segment trees, network flows, and complexity proofs with annotated contest solutions.',
      icon: '⚡',
      uni_name: 'Shahjalal University of Science and Technology (SUST)',
      sessions: '2020-2024',
      is_verified: 1,
      created_by: 'user-peer-002',
    },
    {
      id: 'comm-exam-warroom',
      name: 'Finals Exam War Room',
      type: 'exam_prep',
      description: 'High-yield revision sprints, Pomodoro focus rooms, and crowdsourced predicted exam matrices.',
      icon: '🎯',
      uni_name: 'Bangladesh University of Engineering and Technology (BUET)',
      sessions: '2021-2022',
      is_verified: 0,
      created_by: 'user-scholar-001',
    },
  ];

  for (const c of communities) {
    await run(
      `INSERT OR IGNORE INTO communities (id, name, type, description, icon, uni_name, sessions, is_verified, created_by, visibility, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'public', ?, ?)`,
      [c.id, c.name, c.type, c.description, c.icon, c.uni_name, c.sessions, c.is_verified, c.created_by, isoDaysAgo(40), isoDaysAgo(1)]
    );
  }

  const memberships = [
    ['comm-buet-cse', 'user-admin-001', 'owner', 5],
    ['comm-buet-cse', 'user-scholar-001', 'admin', 4],
    ['comm-buet-cse', 'user-peer-005', 'member', 1],
    ['comm-ml-research', 'user-peer-003', 'owner', 5],
    ['comm-ml-research', 'user-admin-001', 'moderator', 3],
    ['comm-ml-research', 'user-scholar-001', 'member', 1],
    ['comm-ml-research', 'user-peer-004', 'elder', 2],
    ['comm-ml-research', 'user-peer-001', 'member', 1],
    ['comm-dsa-arena', 'user-peer-002', 'owner', 5],
    ['comm-dsa-arena', 'user-scholar-001', 'moderator', 3],
    ['comm-dsa-arena', 'user-admin-001', 'member', 1],
    ['comm-exam-warroom', 'user-scholar-001', 'owner', 5],
    ['comm-exam-warroom', 'user-admin-001', 'admin', 4],
    ['comm-exam-warroom', 'user-peer-001', 'member', 1],
    ['comm-exam-warroom', 'user-peer-002', 'member', 1],
  ];

  for (const [cid, uid, role, level] of memberships) {
    await run(
      `INSERT OR IGNORE INTO community_members (community_id, user_id, role, role_level, joined_at)
       VALUES (?, ?, ?, ?, ?)`,
      [cid, uid, role, level, isoDaysAgo(30)]
    );
  }

  // ── 4. CONNECTIONS ──────────────────────────────────────────────────────────
  const connections = [
    ['conn-001', 'user-scholar-001', 'user-peer-001', 'accepted'],
    ['conn-002', 'user-scholar-001', 'user-peer-002', 'accepted'],
    ['conn-003', 'user-scholar-001', 'user-peer-003', 'accepted'],
    ['conn-004', 'user-admin-001', 'user-scholar-001', 'accepted'],
  ];

  for (const [id, u1, u2, status] of connections) {
    await run(
      `INSERT OR IGNORE INTO connections (id, user_id, friend_id, status, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [id, u1, u2, status, isoDaysAgo(20), isoDaysAgo(20)]
    );
  }

  // ── 5. POSTS, LIKES, COMMENTS ───────────────────────────────────────────────
  const posts = [
    {
      id: 'post-001',
      author_id: 'user-admin-001',
      community_id: 'comm-buet-cse',
      title: 'Welcome to Uni-Mind v2.0 — Exam Predictor & SM-2 Active Recall Live!',
      content: 'Scholars, we have rolled out **Past-Paper Exam Analysis**, **Spaced Repetition Flashcards (SM-2)**, and **Verified Educator Badges**. Upload your semester notes to start earning Knowledge XP and building your study streak.',
      type: 'announcement',
      tags: JSON.stringify(['unimind-v2', 'announcement', 'exam-prep']),
      is_pinned: 1,
      view_count: 342,
      created_at: isoDaysAgo(1, 9),
    },
    {
      id: 'post-002',
      author_id: 'user-scholar-001',
      community_id: 'comm-buet-cse',
      title: 'CSE 301 Operating Systems: Virtual Memory Cheat Sheet & Page Replacement Matrix',
      content: 'Just ran 4 years of OS finals through the Exam Predictor. **Belady\'s Anomaly**, **Multi-level Page Tables**, and **Banker\'s Algorithm** appeared in 92% of papers. Sharing my summarized breakdown inside the BUET CSE folder!',
      type: 'study_guide',
      tags: JSON.stringify(['CSE301', 'operating-systems', 'virtual-memory']),
      is_pinned: 0,
      view_count: 189,
      created_at: isoDaysAgo(2, 14),
    },
    {
      id: 'post-003',
      author_id: 'user-peer-002',
      community_id: 'comm-dsa-arena',
      title: 'Intuition Behind Amortized Analysis: Potential Method Made Visual',
      content: 'Most students memorize dynamic array doubling as O(1) amortized without seeing *why* the potential function Φ = 2n - m works cleanly. Here is a quick proof pattern that shows up constantly in CSE 207 midterms and finals.',
      type: 'discussion',
      tags: JSON.stringify(['algorithms', 'CSE207', 'amortized-analysis']),
      is_pinned: 0,
      view_count: 156,
      created_at: isoDaysAgo(3, 16),
    },
    {
      id: 'post-004',
      author_id: 'user-peer-003',
      community_id: 'comm-ml-research',
      title: 'Notes from FlashAttention-2 Critique: Memory Hierarchy Is Everything',
      content: 'Reducing HBM reads/writes by tiling Q, K, V in SRAM gives 2x speedup over v1 without changing a single FLOP. Key takeaway for systems engineers: arithmetic intensity beats theoretical peak FLOPs on modern GPUs.',
      type: 'research',
      tags: JSON.stringify(['transformers', 'gpu-systems', 'flash-attention']),
      is_pinned: 1,
      view_count: 274,
      created_at: isoDaysAgo(4, 11),
    },
    {
      id: 'post-005',
      author_id: 'user-peer-001',
      community_id: 'comm-ml-research',
      title: 'Common Pitfall in Cross-Validation with Time-Series Data',
      content: 'Reminder for capstone projects: never use random K-Fold on temporal data! Future leakage inflates validation R² dramatically. Always switch to expanding-window or blocked time-series splits.',
      type: 'tip',
      tags: JSON.stringify(['data-science', 'validation', 'ml']),
      is_pinned: 0,
      view_count: 121,
      created_at: isoDaysAgo(5, 13),
    },
    {
      id: 'post-006',
      author_id: 'user-peer-004',
      community_id: 'comm-ml-research',
      title: 'Direct Preference Optimization vs PPO: Stability Benchmarks',
      content: 'Compiled a comparison table of KL divergence drift, GPU memory footprint, and win-rate variance across three open models. DPO wins dramatically for single-node academic lab budgets.',
      type: 'research',
      tags: JSON.stringify(['rlhf', 'dpo', 'alignment']),
      is_pinned: 0,
      view_count: 198,
      created_at: isoDaysAgo(6, 19),
    },
    {
      id: 'post-007',
      author_id: 'user-peer-005',
      community_id: 'comm-exam-warroom',
      title: 'Pomodoro Sprint Tonight at 21:00 BST — Linear Algebra Eigenvalues',
      content: 'Running 3x 25-minute focus blocks on orthogonality, SVD, and spectral theorem proofs. Join the Focus Room in Analytics & Study Sessions!',
      type: 'event',
      tags: JSON.stringify(['study-sprint', 'MATH245', 'linear-algebra']),
      is_pinned: 0,
      view_count: 88,
      created_at: isoDaysAgo(1, 20),
    },
    {
      id: 'post-008',
      author_id: 'user-scholar-001',
      community_id: 'comm-exam-warroom',
      title: 'Pipeline Hazards Quick Mental Model (Structural, Data, Control)',
      content: 'For CSE 313: forwarding solves RAW hazards except load-use (needs 1 bubble stall). Branch prediction + BTB shrinks control hazard penalty. Made 12 SM-2 flashcards covering every hazard case.',
      type: 'study_guide',
      tags: JSON.stringify(['CSE313', 'architecture', 'pipelining']),
      is_pinned: 0,
      view_count: 134,
      created_at: isoDaysAgo(2, 22),
    },
  ];

  for (const p of posts) {
    await run(
      `INSERT OR IGNORE INTO posts (id, author_id, community_id, title, content, type, tags, is_pinned, view_count, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [p.id, p.author_id, p.community_id, p.title, p.content, p.type, p.tags, p.is_pinned, p.view_count, p.created_at, p.created_at]
    );
  }

  const likes = [
    ['post-001', 'user-scholar-001'],
    ['post-001', 'user-peer-001'],
    ['post-001', 'user-peer-002'],
    ['post-002', 'user-admin-001'],
    ['post-002', 'user-peer-002'],
    ['post-003', 'user-scholar-001'],
    ['post-004', 'user-scholar-001'],
    ['post-004', 'user-admin-001'],
    ['post-004', 'user-peer-004'],
    ['post-005', 'user-scholar-001'],
    ['post-006', 'user-peer-003'],
    ['post-008', 'user-peer-003'],
  ];

  for (const [pid, uid] of likes) {
    await run(`INSERT OR IGNORE INTO post_likes (post_id, user_id, created_at) VALUES (?, ?, ?)`, [pid, uid, isoDaysAgo(1)]);
  }

  const comments = [
    ['cmt-001', 'post-001', 'user-scholar-001', 'The SM-2 due queue is already saving me so much time before finals!'],
    ['cmt-002', 'post-002', 'user-peer-002', 'Belady\'s anomaly question caught so many people last year — great catch highlighting FIFO vs LRU.'],
    ['cmt-003', 'post-003', 'user-scholar-001', 'Potential method Φ = 2n - m clicked immediately with this explanation.'],
    ['cmt-004', 'post-004', 'user-admin-001', 'Verified this for the Systems Reading Group syllabus — excellent IO-awareness breakdown.'],
    ['cmt-005', 'post-005', 'user-peer-004', 'Blocked CV with a gap buffer is a lifesaver for financial/sensor forecasting too.'],
    ['cmt-006', 'post-008', 'user-peer-003', 'Also worth noting branch delay slots in classic MIPS vs modern predicted pipelines!'],
  ];

  for (const [id, pid, uid, content] of comments) {
    await run(
      `INSERT OR IGNORE INTO post_comments (id, post_id, author_id, content, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [id, pid, uid, content, isoDaysAgo(1), isoDaysAgo(1)]
    );
  }

  // ── 6. FOLDERS & NOTES ──────────────────────────────────────────────────────
  const folders = [
    ['fld-os', 'user-scholar-001', 'comm-buet-cse', 'CSE 301: Operating Systems', '#3b82f6'],
    ['fld-dsa', 'user-scholar-001', 'comm-dsa-arena', 'CSE 207: Data Structures & Algorithms', '#10b981'],
    ['fld-arch', 'user-scholar-001', 'comm-buet-cse', 'CSE 313: Computer Architecture', '#8b5cf6'],
    ['fld-math', 'user-scholar-001', null, 'MATH 245: Linear Algebra', '#f59e0b'],
    ['fld-ml', 'user-scholar-001', 'comm-ml-research', 'AI & Deep Learning Notes', '#ec4899'],
    ['fld-admin', 'user-admin-001', 'comm-buet-cse', 'Faculty Reference Guides', '#06b6d4'],
  ];

  for (const [id, uid, cid, name, color] of folders) {
    await run(
      `INSERT OR IGNORE INTO folders (id, user_id, community_id, name, color, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [id, uid, cid, name, color, isoDaysAgo(25), isoDaysAgo(2)]
    );
  }

  const notes = [
    {
      id: 'note-os-1',
      author_id: 'user-scholar-001',
      folder_id: 'fld-os',
      community_id: 'comm-buet-cse',
      title: 'Virtual Memory, Paging & TLB Shootdowns',
      course: 'CSE 301',
      content: `<h2>Virtual Memory Architecture</h2><p>Virtual memory decouples process address spaces from physical RAM frames using page tables cached in the <strong>Translation Lookaside Buffer (TLB)</strong>.</p><ul><li><strong>Effective Access Time (EAT):</strong> α(t + m) + (1 - α)(t + 2m)</li><li><strong>Page Replacement:</strong> OPT (theoretical lower bound), LRU (stack algorithm, no Belady's anomaly), Clock/Second-Chance (hardware practical).</li><li><strong>Thrashing:</strong> Occurs when working set exceeds allocated frames; mitigate via working-set window or page-fault frequency control.</li></ul>`,
      ai_summary: 'Summarizes virtual-to-physical translation, TLB hit ratio impact on EAT, optimal vs LRU/Clock page replacement, and thrashing prevention.',
      is_ai_summarized: 1,
      is_starred: 1,
      quality_score: 94,
      is_verified: 1,
      visibility: 'public',
      studio_data: JSON.stringify({
        summary: 'Key virtual memory concepts: paging, TLB hit math, Belady anomaly, and working-set thrashing control.',
        keyConcepts: ['TLB', 'EAT Formula', 'LRU vs FIFO', 'Thrashing', 'Copy-on-Write'],
      }),
    },
    {
      id: 'note-os-2',
      author_id: 'user-scholar-001',
      folder_id: 'fld-os',
      community_id: 'comm-buet-cse',
      title: 'Deadlocks & Banker\'s Safety Algorithm',
      course: 'CSE 301',
      content: `<h2>Coffman Conditions for Deadlock</h2><ol><li>Mutual Exclusion</li><li>Hold and Wait</li><li>No Preemption</li><li>Circular Wait</li></ol><p><strong>Banker's Algorithm:</strong> Maintain Need = Max - Allocation. A state is <em>safe</em> if there exists a sequence allowing every process to finish with available resources.</p>`,
      ai_summary: 'Covers the four Coffman conditions and how Banker\'s Algorithm verifies safe resource allocation sequences.',
      is_ai_summarized: 1,
      is_starred: 0,
      quality_score: 88,
      is_verified: 1,
      visibility: 'public',
      studio_data: JSON.stringify({ keyConcepts: ['Coffman Conditions', 'Resource Allocation Graph', 'Safe Sequence'] }),
    },
    {
      id: 'note-dsa-1',
      author_id: 'user-scholar-001',
      folder_id: 'fld-dsa',
      community_id: 'comm-dsa-arena',
      title: 'Dynamic Programming Patterns & Memoization',
      course: 'CSE 207',
      content: `<h2>Core DP Families</h2><ul><li><strong>0/1 Knapsack:</strong> O(nW) state transition dp[i][w] = max(dp[i-1][w], val + dp[i-1][w-wt]).</li><li><strong>LIS:</strong> O(n log n) via patience sorting binary search tails array.</li><li><strong>Interval DP:</strong> Matrix Chain Multiplication, Burst Balloons.</li><li><strong>Bitmask DP:</strong> Traveling Salesman Problem in O(n² 2ⁿ).</li></ul>`,
      ai_summary: 'Categorizes knapsack, sequence, interval, and bitmask DP templates with time/space complexities.',
      is_ai_summarized: 1,
      is_starred: 1,
      quality_score: 96,
      is_verified: 1,
      visibility: 'public',
      studio_data: JSON.stringify({ keyConcepts: ['Optimal Substructure', 'Overlapping Subproblems', 'Bitmask DP'] }),
    },
    {
      id: 'note-dsa-2',
      author_id: 'user-scholar-001',
      folder_id: 'fld-dsa',
      community_id: 'comm-dsa-arena',
      title: 'Shortest Paths: Dijkstra, Bellman-Ford & Floyd-Warshall',
      course: 'CSE 207',
      content: `<h2>Comparison Matrix</h2><p><strong>Dijkstra</strong> uses a min-heap for O((V+E) log V) with non-negative weights. <strong>Bellman-Ford</strong> handles negative edges and detects negative cycles in O(VE). <strong>Floyd-Warshall</strong> solves all-pairs shortest paths in O(V³).</p>`,
      ai_summary: 'Contrasts single-source and all-pairs shortest path algorithms under positive and negative weight constraints.',
      is_ai_summarized: 1,
      is_starred: 0,
      quality_score: 85,
      is_verified: 0,
      visibility: 'class',
      studio_data: JSON.stringify({ keyConcepts: ['Greedy Relaxation', 'Negative Cycles', 'All-Pairs DP'] }),
    },
    {
      id: 'note-arch-1',
      author_id: 'user-scholar-001',
      folder_id: 'fld-arch',
      community_id: 'comm-buet-cse',
      title: '5-Stage RISC Pipeline & Hazard Resolution',
      course: 'CSE 313',
      content: `<h2>Pipeline Stages: IF → ID → EX → MEM → WB</h2><p>Data hazards resolved via <strong>EX/MEM and MEM/WB forwarding</strong>. Load-use hazard requires 1 hardware interlock stall. Control hazards mitigated with 2-bit saturating branch predictors and Branch Target Buffers (BTB).</p>`,
      ai_summary: 'Explains classic 5-stage pipelining, forwarding paths, load-use stalls, and dynamic branch prediction.',
      is_ai_summarized: 1,
      is_starred: 1,
      quality_score: 91,
      is_verified: 0,
      visibility: 'public',
      studio_data: JSON.stringify({ keyConcepts: ['Forwarding', 'Load-Use Stall', '2-Bit Predictor', 'BTB'] }),
    },
    {
      id: 'note-math-1',
      author_id: 'user-scholar-001',
      folder_id: 'fld-math',
      community_id: null,
      title: 'Eigenvalues, SVD & Principal Component Analysis',
      course: 'MATH 245',
      content: `<h2>Singular Value Decomposition</h2><p>Any m×n real matrix A factorizes as <strong>A = U Σ Vᵀ</strong> where U and V are orthogonal and Σ contains non-negative singular values σ₁ ≥ σ₂ ≥ … ≥ 0. PCA projects centered data onto the top-k right singular vectors Vₖ.</p>`,
      ai_summary: 'Connects symmetric matrix eigendecomposition, SVD factorization, and low-rank PCA compression.',
      is_ai_summarized: 1,
      is_starred: 0,
      quality_score: 89,
      is_verified: 0,
      visibility: 'private',
      studio_data: JSON.stringify({ keyConcepts: ['SVD', 'Orthogonal Basis', 'Eckart-Young', 'Covariance Matrix'] }),
    },
    {
      id: 'note-ml-1',
      author_id: 'user-scholar-001',
      folder_id: 'fld-ml',
      community_id: 'comm-ml-research',
      title: 'Attention Is All You Need — Complexity & KV Caching',
      course: 'CSE 472',
      content: `<h2>Scaled Dot-Product Attention</h2><p>Attention(Q, K, V) = softmax(QKᵀ / √dₖ) V. Standard self-attention is O(n² d) in sequence length n. During autoregressive decoding, <strong>KV Caching</strong> drops per-token attention compute to O(n d) while turning generation memory-bandwidth bound.</p>`,
      ai_summary: 'Derives quadratic self-attention complexity, multi-head projection scaling, and KV cache inference trade-offs.',
      is_ai_summarized: 1,
      is_starred: 1,
      quality_score: 95,
      is_verified: 1,
      visibility: 'public',
      studio_data: JSON.stringify({ keyConcepts: ['Scaled Dot-Product', 'KV Cache', 'Multi-Head Attention'] }),
    },
    {
      id: 'note-admin-1',
      author_id: 'user-admin-001',
      folder_id: 'fld-admin',
      community_id: 'comm-buet-cse',
      title: 'Academic Integrity & Verified Note Rubric',
      course: 'GEN 100',
      content: `<h2>Verification Standards</h2><p>Community notes earn the <strong>Verified</strong> badge when reviewed for mathematical rigor, complete citations, and clear Worked Examples.</p>`,
      ai_summary: 'Official rubric used by faculty and moderators to verify high-quality academic notes.',
      is_ai_summarized: 1,
      is_starred: 0,
      quality_score: 98,
      is_verified: 1,
      visibility: 'public',
      studio_data: JSON.stringify({ keyConcepts: ['Peer Review', 'Citations', 'Rubric'] }),
    },
  ];

  for (const n of notes) {
    await run(
      `INSERT OR IGNORE INTO notes (
        id, author_id, folder_id, community_id, title, course, content, ai_summary,
        is_ai_summarized, is_starred, quality_score, is_verified, visibility, studio_data, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        n.id, n.author_id, n.folder_id, n.community_id, n.title, n.course, n.content, n.ai_summary,
        n.is_ai_summarized, n.is_starred, n.quality_score, n.is_verified, n.visibility, n.studio_data,
        isoDaysAgo(10), isoDaysAgo(1),
      ]
    );
  }

  // ── 7. FLASHCARDS (SM-2 due, learning, mastered) ────────────────────────────
  const flashcards = [
    ['fc-01', 'note-os-1', 'user-scholar-001', 'What is Belady\'s Anomaly and which algorithm exhibits it?', 'Increasing allocated page frames increases page faults. Exhibited by FIFO; stack algorithms like LRU and OPT are immune.', 'learning', isoDaysAgo(1), 2.3, 1, 1],
    ['fc-02', 'note-os-1', 'user-scholar-001', 'Write the Effective Access Time (EAT) formula with TLB hit ratio α.', 'EAT = α(t + m) + (1 - α)(t + 2m), where t is TLB lookup time and m is memory access time.', 'new', isoDaysAgo(0), 2.5, 1, 0],
    ['fc-03', 'note-os-2', 'user-scholar-001', 'Name the four Coffman conditions necessary for deadlock.', '1) Mutual Exclusion, 2) Hold and Wait, 3) No Preemption, 4) Circular Wait.', 'mastered', isoDaysAhead(5), 2.7, 8, 3],
    ['fc-04', 'note-os-2', 'user-scholar-001', 'What makes a system state "safe" in Banker\'s Algorithm?', 'There exists a safe execution sequence <P1, P2, ..., Pn> where each Pi\'s remaining Need can be satisfied by current Available plus resources held by prior processes.', 'learning', isoDaysAgo(2), 2.4, 2, 1],
    ['fc-05', 'note-dsa-1', 'user-scholar-001', 'What is the time complexity of finding LIS using patience sorting?', 'O(n log n) using a sorted tails array updated via binary search.', 'mastered', isoDaysAhead(7), 2.6, 12, 4],
    ['fc-06', 'note-dsa-1', 'user-scholar-001', 'How does Bitmask DP solve the Traveling Salesman Problem?', 'State dp[mask][u] stores min cost visiting subset `mask` ending at node u. Complexity: O(n² · 2ⁿ).', 'new', isoDaysAgo(1), 2.5, 1, 0],
    ['fc-07', 'note-dsa-2', 'user-scholar-001', 'When does Dijkstra\'s algorithm fail?', 'When the graph contains negative-weight edges; use Bellman-Ford instead.', 'mastered', isoDaysAhead(10), 2.8, 15, 5],
    ['fc-08', 'note-arch-1', 'user-scholar-001', 'Can forwarding eliminate a load-use data hazard completely?', 'No. The loaded value isn\'t available until after MEM, so 1 bubble stall is required before EX of the dependent instruction.', 'learning', isoDaysAgo(0), 2.4, 1, 1],
    ['fc-09', 'note-arch-1', 'user-scholar-001', 'Why use a 2-bit saturating counter instead of a 1-bit branch predictor?', 'A 2-bit predictor resists a single anomalous loop exit, cutting mispredictions in nested loops from 2 per loop down to 1.', 'new', isoDaysAgo(3), 2.5, 1, 0],
    ['fc-10', 'note-math-1', 'user-scholar-001', 'State the SVD factorization for any m×n real matrix A.', 'A = U Σ Vᵀ, where U (m×m) and V (n×n) are orthogonal matrices and Σ (m×n) is diagonal with non-negative singular values.', 'learning', isoDaysAgo(1), 2.5, 2, 1],
    ['fc-11', 'note-ml-1', 'user-scholar-001', 'Why divide QKᵀ by √dₖ in Scaled Dot-Product Attention?', 'To keep variance near 1 so softmax inputs don\'t grow too large and saturate gradients into vanishing regions.', 'mastered', isoDaysAhead(6), 2.7, 9, 3],
    ['fc-12', 'note-ml-1', 'user-scholar-001', 'What bottleneck does KV caching create during long-context LLM decoding?', 'Memory bandwidth and VRAM capacity become the primary bottleneck since cached K and V tensors scale linearly with batch × sequence length.', 'new', isoDaysAgo(0), 2.5, 1, 0],
  ];

  for (const [id, noteId, uid, q, a, status, nextReview, ef, interval, reps] of flashcards) {
    await run(
      `INSERT OR IGNORE INTO flashcards (
        id, note_id, user_id, question, answer, status, last_reviewed_at, ease_factor, interval_days, repetitions, next_review_at, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [id, noteId, uid, q, a, status, isoDaysAgo(reps > 0 ? 2 : 0), ef, interval, reps, nextReview, isoDaysAgo(12)]
    );
  }

  // ── 8. EXAM PAPERS ──────────────────────────────────────────────────────────
  const examPapers = [
    {
      id: 'exam-os-2024',
      user_id: 'user-scholar-001',
      course_code: 'CSE 301',
      title: 'Operating Systems Final Examination — 2024',
      institution: 'BUET',
      year: '2024',
      semester: 'Level 3 Term 1',
      raw_text: 'Q1. Explain virtual memory paging and calculate Effective Access Time (EAT) with 96% TLB hit rate. Compare LRU, Clock, and FIFO page replacement and prove Belady\'s anomaly on FIFO. Q2. State the four Coffman conditions for deadlock. Apply Banker\'s Algorithm to determine whether the allocation matrix is in a safe state. Q3. Contrast preemptive Round Robin and Multilevel Feedback Queue CPU scheduling with Gantt charts. Q4. Design an inode-based file system supporting 12 direct pointers, single, double, and triple indirect blocks. Calculate max file size for 4KB blocks.',
      analysis_json: JSON.stringify({
        topicFrequency: [
          { topic: 'Virtual Memory & Paging', count: 5, weight: 32, priority: 'high' },
          { topic: 'Deadlocks & Banker\'s Algorithm', count: 4, weight: 26, priority: 'high' },
          { topic: 'CPU Scheduling', count: 3, weight: 22, priority: 'medium' },
          { topic: 'File Systems & Inodes', count: 3, weight: 20, priority: 'medium' },
        ],
        predictions: [
          'TLB Effective Access Time calculation + multi-level page table size derivation (92% probability)',
          'Banker\'s Algorithm safety sequence trace on 5 processes & 3 resource types (86% probability)',
          'Compare FIFO vs LRU page faults on a reference string (81% probability)',
          'Inode maximum file size calculation with indirect block pointers (74% probability)',
        ],
        studyTips: [
          'Practice tracing Banker\'s Algorithm under 6 minutes without arithmetic slips.',
          'Memorize exact unit conversions: 4KB = 2^12 bytes, 32-bit pointer = 4 bytes.',
        ],
        mockQuestions: [
          {
            question: 'With TLB lookup t = 10ns, RAM access m = 100ns, and hit ratio α = 0.90, what is EAT?',
            options: ['110 ns', '120 ns', '130 ns', '190 ns'],
            correctIndex: 1,
            topic: 'Virtual Memory & Paging',
            explanation: 'EAT = 0.90*(10+100) + 0.10*(10+200) = 99 + 21 = 120 ns.',
          },
        ],
      }),
    },
    {
      id: 'exam-dsa-2024',
      user_id: 'user-scholar-001',
      course_code: 'CSE 207',
      title: 'Data Structures & Algorithms II Final — 2024',
      institution: 'BUET',
      year: '2024',
      semester: 'Level 2 Term 2',
      raw_text: 'Q1. Prove the amortized cost of dynamic array doubling using both Accounting and Potential methods. Q2. Formulate the DP recurrence for 0/1 Knapsack and reconstruct the optimal subset. Q3. Contrast Dijkstra and Bellman-Ford shortest path algorithms; show how Bellman-Ford detects negative cycles. Q4. Analyze Max-Flow Min-Cut theorem using Ford-Fulkerson and Edmonds-Karp BFS augmenting paths.',
      analysis_json: JSON.stringify({
        topicFrequency: [
          { topic: 'Dynamic Programming', count: 6, weight: 34, priority: 'high' },
          { topic: 'Shortest Paths', count: 4, weight: 24, priority: 'high' },
          { topic: 'Amortized Analysis', count: 3, weight: 22, priority: 'medium' },
          { topic: 'Network Flow', count: 3, weight: 20, priority: 'medium' },
        ],
        predictions: [
          'Amortized analysis potential function proof for dynamic table insert/delete (88% probability)',
          'DP state transition + reconstruction trace (90% probability)',
          'Edmonds-Karp O(VE²) BFS augmenting path example (76% probability)',
        ],
        studyTips: ['Always verify base cases and boundary indices for DP recurrences.'],
        mockQuestions: [],
      }),
    },
    {
      id: 'exam-arch-2023',
      user_id: 'user-scholar-001',
      course_code: 'CSE 313',
      title: 'Computer Architecture & Pipeline Hazards — 2023',
      institution: 'BUET',
      year: '2023',
      semester: 'Level 3 Term 2',
      raw_text: 'Q1. Trace a 5-stage MIPS pipeline sequence with load-use stalls and EX/MEM forwarding paths. Q2. Calculate AMAT for a 2-level cache hierarchy with L1 miss rate 4% and L2 miss rate 15%. Q3. Explain Tomasulo\'s algorithm and reservation stations for dynamic scheduling.',
      analysis_json: JSON.stringify({
        topicFrequency: [
          { topic: 'Pipelining & Hazards', count: 5, weight: 38, priority: 'high' },
          { topic: 'Cache Hierarchy & AMAT', count: 4, weight: 34, priority: 'high' },
          { topic: 'Dynamic Scheduling (Tomasulo)', count: 3, weight: 28, priority: 'medium' },
        ],
        predictions: [
          'Pipeline cycle-by-cycle stall + forwarding diagram (94% probability)',
          'Multi-level AMAT & associativity miss trade-offs (85% probability)',
        ],
        studyTips: ['Draw vertical pipeline stages cleanly and mark RAW dependencies first.'],
        mockQuestions: [],
      }),
    },
    {
      id: 'exam-math-2024',
      user_id: 'user-scholar-001',
      course_code: 'MATH 245',
      title: 'Linear Algebra & Matrix Theory Final — 2024',
      institution: 'BUET',
      year: '2024',
      semester: 'Level 2 Term 1',
      raw_text: 'Q1. Compute the Singular Value Decomposition (SVD) of a 2x3 matrix and derive its best rank-1 approximation. Q2. Prove the Spectral Theorem for real symmetric matrices. Q3. Apply Gram-Schmidt orthogonalization and QR decomposition to solve a least-squares regression problem.',
      analysis_json: JSON.stringify({
        topicFrequency: [
          { topic: 'SVD & Low-Rank Approximation', count: 4, weight: 35, priority: 'high' },
          { topic: 'Eigenvalues & Spectral Theorem', count: 4, weight: 35, priority: 'high' },
          { topic: 'Orthogonality & Least Squares', count: 3, weight: 30, priority: 'medium' },
        ],
        predictions: [
          'Compute full SVD A = UΣVᵀ and interpret singular values geometrically (91% probability)',
          'Gram-Schmidt process leading to QR factorization (82% probability)',
        ],
        studyTips: ['Check orthogonality of U and V columns with quick dot products.'],
        mockQuestions: [],
      }),
    },
  ];

  for (const e of examPapers) {
    await run(
      `INSERT OR IGNORE INTO exam_papers (id, user_id, course_code, title, institution, year, semester, raw_text, analysis_json, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [e.id, e.user_id, e.course_code, e.title, e.institution, e.year, e.semester, e.raw_text, e.analysis_json, isoDaysAgo(6)]
    );
  }

  // ── 9. QUIZ ATTEMPTS ────────────────────────────────────────────────────────
  const quizAttempts = [
    ['qa-01', 'user-scholar-001', 'CSE 301', 'Virtual Memory & Paging', 5, 5, '[]', 1],
    ['qa-02', 'user-scholar-001', 'CSE 301', 'File Systems & Inodes', 3, 5, JSON.stringify(['Indirect Block Math', 'Journaling Recovery']), 3],
    ['qa-03', 'user-scholar-001', 'CSE 207', 'Dynamic Programming', 4, 5, JSON.stringify(['Bitmask DP Transitions']), 5],
    ['qa-04', 'user-scholar-001', 'CSE 207', 'Network Flow', 2, 5, JSON.stringify(['Min-Cut Proof', 'Residual Capacity', 'Bipartite Matching']), 8],
    ['qa-05', 'user-scholar-001', 'CSE 313', 'Pipelining & Hazards', 4, 5, JSON.stringify(['Branch Delay Slots']), 10],
    ['qa-06', 'user-scholar-001', 'MATH 245', 'SVD & Orthogonality', 4, 5, JSON.stringify(['Pseudoinverse Properties']), 12],
  ];

  for (const [id, uid, course, topic, score, total, weak, daysAgo] of quizAttempts) {
    await run(
      `INSERT OR IGNORE INTO quiz_attempts (id, user_id, course_code, topic, score, total_questions, weak_topics_json, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [id, uid, course, topic, score, total, weak, isoDaysAgo(daysAgo, 15)]
    );
  }

  // ── 10. TASKS, WEEKLY GOALS, LONG TERM GOALS ───────────────────────────────
  const ltg = [
    ['ltg-01', 'user-scholar-001', 'Score 3.90+ GPA in Level 3 Term 1 Finals', 68, '#3b82f6'],
    ['ltg-02', 'user-scholar-001', 'Publish Undergraduate Systems Thesis Preprint', 42, '#8b5cf6'],
  ];

  for (const [id, uid, goal, prog, color] of ltg) {
    await run(
      `INSERT OR IGNORE INTO long_term_goals (id, user_id, goal, progress, color, created_at)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [id, uid, goal, prog, color, isoDaysAgo(35)]
    );
  }

  const wg = [
    ['wg-01', 'user-scholar-001', 'ltg-01', 'Master Virtual Memory & Banker\'s Algorithm', 75, 4, 3, '#3b82f6'],
    ['wg-02', 'user-scholar-001', 'ltg-01', 'Complete 3 Timed CSE 207 Mock Exams', 50, 4, 2, '#10b981'],
    ['wg-03', 'user-scholar-001', 'ltg-02', 'Draft FlashAttention Benchmark Evaluation Section', 25, 4, 1, '#ec4899'],
  ];

  for (const [id, uid, ltgId, goal, prog, target, done, color] of wg) {
    await run(
      `INSERT OR IGNORE INTO weekly_goals (id, user_id, long_term_goal_id, goal, progress, target_segments, completed_segments, color, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [id, uid, ltgId, goal, prog, target, done, color, isoDaysAgo(7)]
    );
  }

  const tasks = [
    ['task-01', 'user-scholar-001', 'Solve 5 TLB & EAT Numericals', 'Work through BUET 2021-2024 paging problems.', isoDaysAhead(0, 22), 'in_progress', 'high', 'wg-01', 'ltg-01', 1.5],
    ['task-02', 'user-scholar-001', 'Review 12 Due SM-2 Flashcards', 'Keep the 14-day study streak alive before midnight.', isoDaysAhead(0, 23), 'pending', 'high', 'wg-01', 'ltg-01', 0.5],
    ['task-03', 'user-scholar-001', 'Re-derive Edmonds-Karp Proof', 'Address weak topic flagged by Analytics.', isoDaysAhead(1, 18), 'pending', 'high', 'wg-02', 'ltg-01', 2.0],
    ['task-04', 'user-scholar-001', 'Annotate Inode Indirect Pointer Diagram', 'Add worked 4KB block file-size table to note.', isoDaysAhead(2, 17), 'pending', 'medium', 'wg-01', 'ltg-01', 1.0],
    ['task-05', 'user-scholar-001', 'Run Mock Exam: CSE 313 Pipelines', 'Timed 5-question quiz in Exam Predictor.', isoDaysAhead(3, 19), 'pending', 'medium', 'wg-02', 'ltg-01', 1.0],
    ['task-06', 'user-scholar-001', 'Summarize FlashAttention-2 Memory Tiling', 'Update research reading group slides.', isoDaysAhead(4, 15), 'pending', 'low', 'wg-03', 'ltg-02', 2.5],
    ['task-07', 'user-scholar-001', 'Verify Banker\'s Algorithm Safe Sequence Trace', 'Completed with peer study group.', isoDaysAgo(1, 20), 'completed', 'high', 'wg-01', 'ltg-01', 1.5],
    ['task-08', 'user-scholar-001', 'Clean up MATH 245 SVD Cheat Sheet', 'Formatted matrix factorization steps.', isoDaysAgo(2, 18), 'completed', 'low', 'wg-02', 'ltg-01', 1.0],
  ];

  for (const [id, uid, title, desc, due, status, priority, wgId, ltgId, hrs] of tasks) {
    await run(
      `INSERT OR IGNORE INTO tasks (
        id, user_id, title, description, due_date, status, priority, weekly_goal_id, long_term_goal_id, estimated_hours, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [id, uid, title, desc, due, status, priority, wgId, ltgId, hrs, isoDaysAgo(4), isoDaysAgo(1)]
    );
  }

  // ── 11. STUDY SESSIONS (12 weeks spread for heatmap!) ───────────────────────
  const studySessions = [
    ['ss-01', 'user-scholar-001', 'task-01', 'OS Deep Focus Room', 50, 1, 100, 0],
    ['ss-02', 'user-scholar-001', 'task-07', 'Finals War Room', 45, 1, 90, 2],
    ['ss-03', 'user-scholar-001', 'task-08', 'Linear Algebra Sprint', 30, 1, 60, 5],
    ['ss-04', 'user-scholar-001', 'task-03', 'Algorithms Arena', 60, 1, 120, 9],
    ['ss-05', 'user-scholar-001', null, 'Silent Library Pod', 25, 1, 50, 14],
    ['ss-06', 'user-scholar-001', null, 'OS Deep Focus Room', 50, 1, 100, 21],
    ['ss-07', 'user-scholar-001', null, 'Global AI Paper Sprint', 40, 1, 80, 32],
    ['ss-08', 'user-scholar-001', null, 'Finals War Room', 55, 1, 110, 44],
    ['ss-09', 'user-scholar-001', null, 'Silent Library Pod', 35, 1, 70, 58],
    ['ss-10', 'user-scholar-001', null, 'Algorithms Arena', 45, 1, 90, 74],
    ['ss-11', 'user-peer-002', null, 'Algorithms Arena', 50, 1, 100, 0],
    ['ss-12', 'user-peer-003', null, 'Global AI Paper Sprint', 60, 1, 120, 1],
  ];

  for (const [id, uid, tid, room, mins, completed, xp, daysAgo] of studySessions) {
    await run(
      `INSERT OR IGNORE INTO study_sessions (id, user_id, task_id, room_name, duration_minutes, completed, xp_earned, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [id, uid, tid, room, mins, completed, xp, isoDaysAgo(daysAgo, 19)]
    );
  }

  // ── 12. RESEARCH PAPERS & COLLABORATORS ─────────────────────────────────────
  const papers = [
    ['rp-01', 'user-scholar-001', 'FlashAttention-2: Faster Attention with Better Parallelism and Work Partitioning', 'Tri Dao', 'IO-aware tiling algorithm achieving ~2x speedup over FlashAttention by minimizing HBM memory reads and optimizing warp-level parallelism.', 'ICLR', '2024', 1840, 'https://arxiv.org/abs/2307.08691', 'reading'],
    ['rp-02', 'user-scholar-001', 'Attention Is All You Need', 'Vaswani et al.', 'Introduces the Transformer architecture built entirely on multi-head self-attention mechanisms, replacing recurrence.', 'NeurIPS', '2017', 124500, 'https://arxiv.org/abs/1706.03762', 'read'],
    ['rp-03', 'user-scholar-001', 'Direct Preference Optimization: Your Language Model is Secretly a Reward Model', 'Rafailov et al.', 'Reformulates RLHF reward maximization as a simple closed-form classification objective without training a separate reward model.', 'NeurIPS', '2023', 4210, 'https://arxiv.org/abs/2305.18290', 'to_read'],
    ['rp-04', 'user-scholar-001', 'PagedAttention & vLLM: Efficient Memory Management for LLM Serving', 'Kwon et al.', 'Applies OS virtual memory paging concepts to KV cache blocks to eliminate memory fragmentation and unlock high-throughput serving.', 'SOSP', '2023', 2390, 'https://arxiv.org/abs/2309.06180', 'reading'],
  ];

  for (const [id, uid, title, authors, abs, journal, year, cites, url, status] of papers) {
    await run(
      `INSERT OR IGNORE INTO research_papers (id, user_id, title, authors, abstract, journal, year, citations, url, status, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [id, uid, title, authors, abs, journal, year, cites, url, status, isoDaysAgo(15), isoDaysAgo(2)]
    );
  }

  const collabs = [
    ['rc-01', 'user-scholar-001', 'Dr. Rafiq Hasan', 'Principal Advisor', 'RH', '#0ea5e9'],
    ['rc-02', 'user-scholar-001', 'Maya Chen', 'Co-Author (Systems)', 'MC', '#f59e0b'],
    ['rc-03', 'user-scholar-001', 'Tanvir Ahmed', 'Benchmark Reviewer', 'TA', '#10b981'],
  ];

  for (const [id, uid, name, role, avatar, color] of collabs) {
    await run(
      `INSERT OR IGNORE INTO research_collaborators (id, user_id, name, role, avatar, color, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [id, uid, name, role, avatar, color, isoDaysAgo(20)]
    );
  }

  // ── 13. CONVERSATIONS & MESSAGES ────────────────────────────────────────────
  const convs = [
    ['conv-01', 'direct', null],
    ['conv-02', 'direct', null],
    ['conv-03', 'group', 'BUET Finals Study Pod'],
  ];

  for (const [id, type, name] of convs) {
    await run(
      `INSERT OR IGNORE INTO conversations (id, type, name, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?)`,
      [id, type, name, isoDaysAgo(10), isoDaysAgo(0, 12)]
    );
  }

  const convMembers = [
    ['conv-01', 'user-scholar-001'], ['conv-01', 'user-peer-002'],
    ['conv-02', 'user-scholar-001'], ['conv-02', 'user-peer-003'],
    ['conv-03', 'user-scholar-001'], ['conv-03', 'user-admin-001'], ['conv-03', 'user-peer-001'],
  ];

  for (const [cid, uid] of convMembers) {
    await run(`INSERT OR IGNORE INTO conversation_members (conversation_id, user_id, joined_at) VALUES (?, ?, ?)`, [cid, uid, isoDaysAgo(10)]);
  }

  const messages = [
    ['msg-01', 'conv-01', 'user-peer-002', 'Hey Adnan, did you finish tracing the Banker\'s Algorithm example for CSE 301?', JSON.stringify({ reactions: { '👍': ['user-scholar-001'] } }), 1, 2],
    ['msg-02', 'conv-01', 'user-scholar-001', 'Yes! Just pushed the worked matrix and SM-2 flashcards to our community folder.', JSON.stringify({}), 1, 2],
    ['msg-03', 'conv-01', 'user-peer-002', 'Awesome, checking it now before our Pomodoro sprint tonight.', JSON.stringify({ reactions: { '🔥': ['user-scholar-001'] } }), 0, 0],
    ['msg-04', 'conv-02', 'user-peer-003', 'Shared my FlashAttention-2 reading notes — let me know what you think of the SRAM tiling section.', JSON.stringify({}), 1, 3],
    ['msg-05', 'conv-02', 'user-scholar-001', 'Loved the analogy to OS cache blocking! Ties directly into our PagedAttention paper.', JSON.stringify({ reactions: { '💡': ['user-peer-003'] } }), 1, 2],
    ['msg-06', 'conv-02', 'user-peer-003', 'Exactly! Want to co-present that comparison next Friday?', JSON.stringify({}), 0, 0],
    ['msg-07', 'conv-03', 'user-admin-001', 'Welcome to the Finals Study Pod! Post any weak topics flagged by your Analytics dashboard.', JSON.stringify({}), 1, 5],
    ['msg-08', 'conv-03', 'user-peer-001', 'My weakest topic right now is Network Flow min-cut proofs — any intuitive references?', JSON.stringify({}), 1, 4],
    ['msg-09', 'conv-03', 'user-scholar-001', 'I just linked a worked Edmonds-Karp BFS walkthrough in CSE 207 notes.', JSON.stringify({}), 1, 3],
    ['msg-10', 'conv-03', 'user-admin-001', 'Great peer mentoring. Remember to verify final exam schedules in your Planner!', JSON.stringify({ reactions: { '✅': ['user-scholar-001', 'user-peer-001'] } }), 1, 1],
  ];

  for (const [id, cid, sid, content, meta, isRead, daysAgo] of messages) {
    await run(
      `INSERT OR IGNORE INTO messages (id, conversation_id, sender_id, content, metadata, is_read, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [id, cid, sid, content, meta, isRead, isoDaysAgo(daysAgo, 11)]
    );
  }

  // ── 14. EVENTS ──────────────────────────────────────────────────────────────
  const events = [
    ['evt-01', 'user-scholar-001', 'comm-exam-warroom', 'CSE 301 Virtual Memory Review Sprint', 'Group problem-solving covering TLB, EAT, and Banker\'s Algorithm.', 'Online Focus Room #1', 'study_session', 14, isoDaysAhead(1, 20), isoDaysAhead(1, 22), 'blue'],
    ['evt-02', 'user-admin-001', 'comm-ml-research', 'Weekly Paper Critique: vLLM & PagedAttention', 'Comparing OS paging with GPU KV-cache block allocation.', 'Research Lounge', 'seminar', 28, isoDaysAhead(3, 18), isoDaysAhead(3, 19), 'purple'],
    ['evt-03', 'user-peer-002', 'comm-dsa-arena', 'Mock Contest: Dynamic Programming & Flow', '90-minute timed problem set with live editorial walkthrough.', 'Arena Channel', 'competition', 42, isoDaysAhead(5, 16), isoDaysAhead(5, 18), 'emerald'],
  ];

  for (const [id, uid, cid, title, desc, loc, etype, cnt, start, end, color] of events) {
    await run(
      `INSERT OR IGNORE INTO events (id, user_id, community_id, title, description, location, event_type, attendees_count, start_time, end_time, color, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [id, uid, cid, title, desc, loc, etype, cnt, start, end, color, isoDaysAgo(5), isoDaysAgo(1)]
    );
  }

  // ── 15. NOTIFICATIONS ───────────────────────────────────────────────────────
  const notifications = [
    ['notif-01', 'user-scholar-001', 'streak', '14-Day Study Streak Active 🔥', 'Complete one flashcard review or focus sprint today to extend your streak to 15 days!', 0, 0],
    ['notif-02', 'user-scholar-001', 'like', 'Dr. Rafiq Hasan verified your OS note', 'Virtual Memory, Paging & TLB Shootdowns received the Verified badge (+50 XP).', 0, 1],
    ['notif-03', 'user-scholar-001', 'message', 'New message from Tanvir Ahmed', 'Awesome, checking it now before our Pomodoro sprint tonight.', 0, 0],
    ['notif-04', 'user-admin-001', 'admin', '3 Pending Metadata Requests', 'Review new institution, major, and session requests in the Admin Registry.', 0, 0],
    ['notif-05', 'user-admin-001', 'moderation', '2 Open Moderation Reports', 'Community items flagged for review in Admin Moderation Queue.', 0, 1],
  ];

  for (const [id, uid, type, title, content, isRead, daysAgo] of notifications) {
    await run(
      `INSERT OR IGNORE INTO notifications (id, user_id, type, title, content, is_read, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [id, uid, type, title, content, isRead, isoDaysAgo(daysAgo, 13)]
    );
  }

  // ── 16. MODERATION REPORTS ──────────────────────────────────────────────────
  const reports = [
    ['rep-01', 'user-peer-001', 'post', 'post-007', 'Pomodoro Sprint Tonight at 21:00 BST — Linear Algebra Eigenvalues', 'Duplicate event announcement across two channels; please verify tag.', 'pending', null, null, 1, null],
    ['rep-02', 'user-peer-005', 'note', 'note-dsa-2', 'Shortest Paths: Dijkstra, Bellman-Ford & Floyd-Warshall', 'Suggest adding citation for CLRS Chapter 24 theorem statement.', 'pending', null, null, 2, null],
    ['rep-03', 'user-scholar-001', 'post', 'post-005', 'Common Pitfall in Cross-Validation with Time-Series Data', 'Initially flagged as off-topic by automated filter.', 'resolved', 'user-admin-001', 'Verified as highly relevant academic methodology advice.', 4, isoDaysAgo(3)],
  ];

  for (const [id, reporter, ttype, tid, preview, reason, status, resolvedBy, resNote, daysAgo, resolvedAt] of reports) {
    await run(
      `INSERT OR IGNORE INTO moderation_reports (
        id, reporter_id, target_type, target_id, target_preview, reason, status, resolved_by, resolution_note, created_at, resolved_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [id, reporter, ttype, tid, preview, reason, status, resolvedBy, resNote, isoDaysAgo(daysAgo), resolvedAt]
    );
  }

  // ── 17. SYSTEM ANNOUNCEMENTS ────────────────────────────────────────────────
  const announcements = [
    ['ann-01', 'Uni-Mind v2.0 Launch', 'Exam Predictor, SM-2 Active Recall Flashcards, Study Focus Rooms, and full Analytics Heatmaps are now live for all scholars.', 'info', null, 1, 'user-admin-001', 1],
    ['ann-02', 'Finals Verified Note Bonus', 'Verified course study guides published this week earn double Knowledge Score XP toward the campus leaderboard.', 'success', 'BUET', 1, 'user-admin-001', 0],
  ];

  for (const [id, title, msg, sev, inst, active, createdBy, daysAgo] of announcements) {
    await run(
      `INSERT OR IGNORE INTO system_announcements (id, title, message, severity, target_institution, is_active, created_by, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [id, title, msg, sev, inst, active, createdBy, isoDaysAgo(daysAgo)]
    );
  }

  // ── 18. ADMIN AUDIT LOGS ────────────────────────────────────────────────────
  const audits = [
    ['aud-01', 'user-admin-001', 'admin@unimind.edu', 'verify_note', 'note', 'note-os-1', 'Granted Verified badge after technical accuracy review', 2],
    ['aud-02', 'user-admin-001', 'admin@unimind.edu', 'resolve_report', 'moderation_report', 'rep-03', 'Dismissed false-positive automated flag on time-series CV post', 3],
    ['aud-03', 'user-admin-001', 'admin@unimind.edu', 'create_announcement', 'system_announcement', 'ann-01', 'Published Uni-Mind v2.0 platform launch banner', 1],
    ['aud-04', 'user-admin-001', 'admin@unimind.edu', 'verify_community', 'community', 'comm-buet-cse', 'Verified BUET CSE 21-22 Study Collective as official department hub', 10],
  ];

  for (const [id, aid, email, action, ttype, tid, details, daysAgo] of audits) {
    await run(
      `INSERT OR IGNORE INTO admin_audit_logs (id, admin_id, admin_email, action, target_type, target_id, details, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [id, aid, email, action, ttype, tid, details, isoDaysAgo(daysAgo)]
    );
  }

  // ── 19. AI PROMPTS & SUGGESTIONS ────────────────────────────────────────────
  const aiPrompts = [
    ['prompt-01', 'Brain', 'Exam Predictor', 'Analyze my past CSE 301 exam papers and predict the top 5 highest-probability questions with solutions.', 'from-purple-500 to-indigo-500'],
    ['prompt-02', 'Sparkles', 'Flashcard Deck', 'Generate 5 rigorous active-recall flashcards from my latest Virtual Memory note as a JSON array.', 'from-cyan-500 to-blue-500'],
    ['prompt-03', 'FileText', 'Study Guide', 'Create a structured Markdown revision guide with Mermaid architecture diagram and LaTeX equations.', 'from-emerald-500 to-teal-500'],
    ['prompt-04', 'Zap', 'Critique Paper', 'Provide a rigorous peer-review style critique of FlashAttention-2 methodology and limitations.', 'from-amber-500 to-orange-500'],
  ];

  for (const [id, icon, label, prompt, color] of aiPrompts) {
    await run(
      `INSERT OR IGNORE INTO ai_prompts (id, icon, label, prompt, color, created_at) VALUES (?, ?, ?, ?, ?, ?)`,
      [id, icon, label, prompt, color, isoDaysAgo(20)]
    );
  }

  const aiSuggestions = [
    ['ais-01', 'user-scholar-001', 'Review 4 Due Flashcards', 'Your CSE 301 TLB & hazard cards are scheduled for SM-2 recall today.', 'Brain', 'Start Review', '/app/analytics'],
    ['ais-02', 'user-scholar-001', 'Run Network Flow Mock Quiz', 'Analytics flagged Min-Cut proofs as your lowest mastery topic (40%).', 'Target', 'Practice Now', '/app/exam-prep'],
    ['ais-03', 'user-scholar-001', 'Extend Your 14-Day Streak', 'Complete one 25-minute Focus Session to earn +50 XP today.', 'Flame', 'Open Timer', '/app/analytics'],
  ];

  for (const [id, uid, title, reason, icon, action, navPath] of aiSuggestions) {
    await run(
      `INSERT OR IGNORE INTO ai_suggestions (id, user_id, title, reason, icon, action, path, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [id, uid, title, reason, icon, action, navPath, isoDaysAgo(0)]
    );
  }

  console.log('[seed_local] Seeded Uni-Mind v2.0 database cleanly.');
}

module.exports = { seedDatabase, makePasswordHash };

// Standalone execution: `node database/seed_local.js`
if (require.main === module) {
  (async () => {
    const rootDir = path.resolve(__dirname, '..');
    const dbPath = path.join(rootDir, 'database', 'local.db');
    const schemaPath = path.join(rootDir, 'database', 'turso_schema.sql');
    fs.mkdirSync(path.dirname(dbPath), { recursive: true });

    let exec;
    let close = () => {};
    try {
      const { DatabaseSync } = require('node:sqlite');
      const sqlite = new DatabaseSync(dbPath);
      sqlite.exec('PRAGMA journal_mode = WAL;');
      sqlite.exec('PRAGMA foreign_keys = ON;');
      if (fs.existsSync(schemaPath)) {
        const schemaSql = fs.readFileSync(schemaPath, 'utf8');
        sqlite.exec(schemaSql);
      }
      exec = async ({ sql, args = [] }) => {
        const isQuery = /^\s*(SELECT|PRAGMA|WITH|EXPLAIN)\b/i.test(sql);
        const stmt = sqlite.prepare(sql);
        if (isQuery) return { rows: stmt.all(...args).map((r) => ({ ...r })), rowsAffected: 0 };
        const info = stmt.run(...args);
        return { rows: [], rowsAffected: Number(info.changes || 0) };
      };
      close = () => sqlite.close();
    } catch (err) {
      const { createClient } = require('@libsql/client');
      const client = createClient({ url: `file:${dbPath.replace(/\\/g, '/')}` });
      exec = async ({ sql, args = [] }) => {
        const res = await client.execute({ sql, args });
        return { rows: (res.rows || []).map((r) => ({ ...r })), rowsAffected: Number(res.rowsAffected || 0) };
      };
      close = () => client.close();
    }

    await seedDatabase(exec);
    close();
  })().catch((err) => {
    console.error('[seed_local] Failed:', err);
    process.exit(1);
  });
}
