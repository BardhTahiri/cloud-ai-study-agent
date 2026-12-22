# Frontend architecture

The existing React/Vite application remains a single frontend backed by the FastAPI `/api` contract. This change separates features without introducing a router framework, state library, or additional service.

## Boundaries

- `src/app/App.tsx`: public/account/workspace route selection, session restoration, logout and session-expiry handling.
- `src/features/auth/AuthPage.tsx`: login and registration forms.
- `src/features/marketing/Welcome.tsx` composes the public page. The hero and `StudyTools` share one in-memory quiz from `PracticeExample`. The sample answers, study plan, round-robin simulation and three-page source example work without a session or provider call.
- `src/features/study/Workspace.tsx`: authenticated navigation and view composition.
- `src/features/study/hooks/useStudyWorkspace.ts`: remote course/package state, creation/deletion and background polling.
- `src/features/study/components/`: composer, package library, result reader and existing result illustration.
- `src/features/study/workspace.css` styles the workspace shell. `practice.css` scopes the studio introduction, current quiz and recent practice list.
- `src/shared/ui/QuestionOrbit.tsx` places native question buttons around a decorative `LightField` canvas. It receives answer flags and a selection callback from the current screen. Quizzes longer than 12 questions have paging controls. The public page and studio use separate state.
- `src/styles/fonts.css` loads Epilogue, Newsreader and JetBrains Mono from local Fontsource packages included in the Vite build.
- `src/shared/ui/StudyPreview.tsx`: shared brand and interactive illustrative study preview; auth does not import marketing.
- `src/api/client.ts` and `src/types/study.ts`: existing transport and API DTOs shared by features. The API remains the source of truth for account ownership and persisted study data.

## Navigation and saved practice

Views use `/workspace#studio`, `#create`, `#library`, `#courses` and `#package/<id>`. The create shortcut focuses the title field. The studio and dedicated creation view share a mounted composer so drafts survive workspace navigation. Reloading clears unsaved drafts. The UI keeps uploaded material and credentials out of local storage.

`RecentPractice` initially selects the most recent unfinished quiz when available. It loads the selected attempt to identify unanswered questions by ID, including gaps. If the map fails to load, a retry and the quiz link remain available. A student with no recent practice can open a ready package or start one.

`#package/<id>/quiz` focuses the first unanswered question, or the progress summary for completed attempts. Appending `/<number>` opens a specific one-based question for review. The reader waits for saved answers before moving focus and leaves it in place on subsequent saves.

The library filters loaded packages by title/status, and requires confirmation before deletion. Newly generated packages open in the reader and continue polling until completion or failure. Course creation selects the new course for the composer. Loading, empty and failed requests have explicit states.

## Scope and rollback

See [practice.md](practice.md) for API, migration and attempt semantics. FastAPI generates Swagger at `/docs`. Existing ownership filters and HttpOnly session cookies remain authoritative. The Immersive update can be reverted by restoring the prior frontend build without a database migration.

## Verification

In `frontend`, run `npm run lint`, `npm test`, `npm run build` and `npm run test:workspace` in that order. The last command uses headless Playwright Chromium and intercepted API responses to test responsive navigation and drafts. Screenshots go under ignored `.taste-skill/workspace-qa`.

After building the local QA images as described in the README, run `python scripts/check_stack.py --browser` from the repository root. This exercises public interactions, authentication, saved attempts, direct question links and document citations with the disposable services and offline provider.
