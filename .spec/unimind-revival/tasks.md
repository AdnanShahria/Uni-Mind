# Uni-Mind v2.0 Revival Tasks

## Stage 1 — Setup & Cleanup (Coordinator)
- [x] Create `.spec/unimind-revival/{spec.md,plan.md,tasks.md}`
- [x] Sanitize hardcoded Turso secret in `scripts/alter_posts_attachments.js`
- [x] Clean unused dependencies in root and frontend `package.json`
- [x] Delete empty stub files in `functions/_api-core/api/` and simplify `pagesRouter.ts`
- [x] Create `.dev.vars.example` and local `.dev.vars`
- [x] Run `npm install`

## Stage 2A — Database & Backend Logic (Subagent A)
- [x] Unify `database/turso_schema.sql` with all missing columns + 6 new tables
- [x] Build `scripts/local-turso-bridge.js` + `database/seed_local.js`
- [x] Build dual-mode `functions/_api-core/db.ts`
- [x] Harden `utils.ts`, `auth.ts`, `dynamicHandler.ts`, `metadata.ts`
- [x] Upgrade `aiProxy.ts` with Local Academic AI Engine (JSON + SSE)
- [x] Implement Admin Panel v2 API in `api/admin/AdminPanel.ts`
- [x] Implement feature APIs in `routes/features.ts` & wire in `index.ts`

## Stage 2B — UI Library, Shell, Landing & Auth (Subagent B)
- [x] Upgrade `index.css` & `tailwind.config.js` semantic tokens & Transitions.dev CSS
- [x] Create `components/libraries/{transitions,bencho,obsidian,aceternity}` & `components/base`
- [x] Upgrade `MainApp.tsx` (lazy routes, AuthGuard, new routes)
- [x] Upgrade `AppLayout.tsx`, `Sidebar.tsx`, `TopBar.tsx` (zero lag + announcements + `/api/search`)
- [x] Upgrade `LandingPage.tsx`, `HeroSection`, `ShowcaseBanner`, `MockInnerView`
- [x] Add 1-Click Judge Demo Login buttons to `AuthPage` / `LoginForm`

## Stage 2C — Features, Admin v2 & Bugfixes (Subagent C)
- [x] Fix `tursoClient.ts` & remove mock-gates across all 7 AI callers
- [x] Fix `AITutorPage` web-search auth, `MessagesPage` batched polling, `FeedPage` Following + Report, `LeaderboardPage`, Settings pages
- [x] Build full Admin Panel v2 (6 tabs)
- [x] Build Exam Prep & PQ Predictor (`/app/exam-prep`)
- [x] Build Academic Analytics & SM-2 Spaced Repetition (`/app/analytics`)
- [x] Build Focus Studio (`/app/focus`)

## Stage 3 — Security Audit, Build & Live Verification (Coordinator)
- [x] `npm run build` (frontend) & `npx tsc --noEmit` (functions)
- [x] `/claude-red` AppSec verification across modified backend endpoints
- [x] Start local bridge + wrangler + vite & run automated API verification script (28/28 passed)
- [x] Verify all 15 SPA routes, assets, and Admin CRUD round-trip (0 failures)
- [ ] Interactive Chrome DevTools visual pass (skipped: Chrome remote debugging dialog timed out)
- [x] Deliver final Bengali + English summary & Judge Demo Guide
