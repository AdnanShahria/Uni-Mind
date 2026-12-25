# Uni-Mind v2.0 Revival Implementation Plan

## Parallel Ownership Matrix
- **Coordinator (Stage 1 & 3):** `.spec/`, `package.json`, `frontend/package.json`, `scripts/alter_posts_attachments.js`, `.dev.vars.example`, stub cleanup, build/typecheck/API/browser QA.
- **Subagent A (DB & Backend):** `database/turso_schema.sql`, `database/seed_local.js`, `scripts/local-turso-bridge.js`, `functions/_api-core/**`.
- **Subagent B (UI Library, Shell, Landing, Auth):** `frontend/src/index.css`, `frontend/tailwind.config.js`, `frontend/src/components/libraries/**`, `frontend/src/components/base/**`, `frontend/src/components/app/**`, `frontend/src/pages/LandingPage.tsx`, `frontend/src/components/HeroSection/**`, `frontend/src/components/ShowcaseBanner.tsx`, `frontend/src/components/MockInnerView.tsx`, `frontend/src/components/AuthPage/**`, `frontend/src/apps/MainApp.tsx`.
- **Subagent C (Features, Admin v2 & Bugfixes):** `frontend/src/utils/tursoClient.ts`, `frontend/src/utils/aiClient.ts`, `frontend/src/pages/admin/**`, `frontend/src/pages/exam-prep/**`, `frontend/src/pages/analytics/**`, `frontend/src/pages/focus/**`, `frontend/src/pages/ai-tutor/AITutorPage.tsx`, `frontend/src/pages/messages/MessagesPage.tsx`, `frontend/src/pages/FeedPage.tsx`, `frontend/src/pages/leaderboard/LeaderboardPage.tsx`, `frontend/src/pages/settings/{PasswordSettingsPage,EmailSettingsPage,DataManagementPage}.tsx`, `frontend/src/pages/notes/workspace/{ChatPane,NoteWorkspaceModal,studioUtils}.*`, `frontend/src/pages/planner/{AIInsights,AIOptimizerModal}.tsx`, `frontend/src/pages/research/ResearchPapersList.tsx`.

## Security Controls (`/claude-red`)
- `/offensive-api-security`: allowlisted tables, strict authz on admin/metadata/moderation routes.
- `/offensive-jwt`: single `getJwtSecret(env)` helper without hardcoded prod fallbacks; verify signature + expiry.
- `/offensive-idor`: enforce actor ownership (`user_id`/`author_id`/membership) on reads, updates, deletes; block role/XP/status self-edits.
- `/offensive-sqli`: parameterized `args` everywhere; strict regex validation for dynamic table/column identifiers.
