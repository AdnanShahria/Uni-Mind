# Uni-Mind v2.0 Revival Specification

## Vision
Transform Uni-Mind into a judge-ready, zero-lag, secure **AI-Powered Academic Operating System** powered by Turso (with seamless local SQLite dev bridge) and Cloudflare Pages Functions.

## Core Functional Requirements
1. **Canonical Database & Dual-Mode Dev Bridge**
   - Unified `database/turso_schema.sql` containing all core + migrated + v2 feature tables.
   - Local dev bridge (`scripts/local-turso-bridge.js`) backed by `database/local.db` implementing `POST /execute`.
   - Rich idempotent seed (`database/seed_local.js`) with Admin & Scholar demo accounts.
2. **Security & Auth Invariants (`/claude-red` Gate)**
   - No hardcoded secrets or fallback JWT secret strings in runtime paths.
   - Strict `ALLOWED_TABLES` allowlist and column blocklist on `PUT /api/dynamic/users` (preventing role/status/XP self-escalation).
   - Server-side `requireAdmin()` guard on all `/api/admin/*` and `GET/PUT /api/metadata-requests` endpoints.
   - Real backend routes for `/auth/change-password`, `/auth/change-email`, `/auth/me`, `/api/account/export`, and `/api/account/reset`.
   - Suspended users rejected on login and admin endpoints.
   - Parameterized SQL queries across all endpoints (no user input interpolated into SQL strings).
3. **Repaired Core Flows**
   - All 7 AI callers route through `/api/ai-proxy` with Local Academic AI Engine fallback when external keys are absent (supports JSON + SSE streaming).
   - `/api/web-search` receives JWT `Authorization` header from `AITutorPage`.
   - Unified `/api/search` replaces broken Supabase join syntax in `TopBar`.
   - Batched `/api/chat/conversations` and `/api/chat/messages` eliminate N+1 polling.
   - `FeedPage` `Following` tab filters by real accepted `connections`; supports reporting content.
   - `LeaderboardPage` uses real DB XP/streaks/verified status with zero random flicker.
4. **Admin Panel v2 (`/app/admin`)**
   - 6 live DB-backed tabs: **Overview**, **Users & Roles**, **Moderation Queue**, **Academic Registry**, **Announcements**, **Audit Logs**.
5. **Flagship Features**
   - **Exam Prep & PQ Predictor (`/app/exam-prep`)**: past paper archive, topic frequency matrix, high-probability predictions, interactive timed Mock Exam mode saving quiz attempts.
   - **Academic Analytics & SM-2 Spaced Repetition (`/app/analytics`)**: mastery radar/bars, weak topic detector, 12-week study consistency heatmap, interactive 3D SM-2 flashcard review awarding XP.
   - **Focus Studio (`/app/focus`)**: Pomodoro/custom radial focus timer, linked planner tasks, session logging with XP & streak updates, active campus study rooms.
6. **UI/UX Quality Standards (`apple-design` × `/ui-ux-adnan-library`)**
   - Source-owned components in `components/libraries/{transitions,bencho,obsidian,aceternity}` and `components/base`.
   - Zero nested `backdrop-blur` inside scrolling containers; no `animate-blob` full-screen repaints.
   - Respect `prefers-reduced-motion` on all animations.
   - Semantic surface & contrast tokens (`>= 4.5:1`) across light and dark themes.
   - Route-level `React.lazy` + `Suspense` code splitting + real `AuthGuard`.

## Acceptance Criteria
- `Given` a non-admin user `When` calling `PUT /api/dynamic/users` with `{ role: "admin" }` `Then` `role` is ignored/blocked and DB role remains unchanged.
- `Given` a non-admin or unauthenticated user `When` calling `/api/admin/*` or `PUT /api/metadata-requests` `Then` HTTP `401` or `403` is returned.
- `Given` the app runs locally without Groq/AgentRouter API keys `When` using AI Tutor, Note Summaries, Flashcards, or Exam Predictor `Then` real streaming/JSON responses are returned from `/api/ai-proxy`.
- `Given` an authenticated user opens `/app/analytics` and reviews a flashcard `Then` SM-2 interval/ease updates in DB and XP increases.
- `Given` an admin posts an announcement `Then` it appears in the global `AppLayout` banner immediately.
- `Given` production build (`npm run build`) and functions typecheck (`npx tsc --noEmit`) `Then` both exit with code `0`.
