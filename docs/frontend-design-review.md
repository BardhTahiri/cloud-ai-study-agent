# Immersive studio and landing page · 20 December 2026

The selected direction gives the active quiz the largest type and uses the blue orbit to navigate questions. Newsreader italics mark section headings. On phones the current title, progress and primary action stay together above the recent list. First-time students see a package action.

The Impeccable review led to three changes. Mobile visitors can jump directly to the new sections, the sample action disappears when the student has entered notes or chosen a file, and the create shortcut opens a focused composer while preserving the draft.

Playwright captured the same test account before and after at 1440 × 900 and 390 × 844. The local gallery at `.taste-skill/immersive/comparison.html` includes full-page captures and interaction details. Git ignores these files. Chromium checks covered 320–1440 px, keyboard navigation and reduced motion. Axe reported no violations on the tested landing, empty studio and populated studio views at desktop and mobile sizes. Physical devices and Safari still need review.

# Impeccable landing amplification ? 20 November 2026

Expanded the opening into a large two-column headline/product composition and added a scroll-controlled, sticky source ? cloud ? study-package sequence. Buttons expose the same three stages to keyboard users. Phones and reduced-motion users receive a compact, manually controlled workflow. No new runtime dependencies were added. The previous silk shader and unrelated text-reveal effects are no longer mounted on this landing page; this request's focal motion explains the cloud request instead.

`CloudJourney` owns the marketing scroll state. Shared `CloudRoute` renders the route and stage highlights; the application's pending/processing display uses it with actual task status. The existing API progress bar remains unchanged. The public walkthrough is explicitly illustrative.

Verification: production build passed; existing workspace browser regression passed with fixture API responses; new `frontend/scripts/verify-landing.mjs` passed at 320/390/768/1024/1440 widths, including desktop scroll reaching completion, sticky positioning, replay, mobile manual-state retention, reduced-motion keyboard controls and no JavaScript errors. Run the landing test against the preview at port 4179.

Impeccable captured desktop/mobile screenshots and normal/reduced-motion frame sequences. Independent motion review initially found divergent marker/line timing; both now follow the identical SVG path with 350 ms ease-out timing. Final review disposition: **ship**, scoped to the captured material-to-cloud button transition at 1000?760. Reduced mode records zero animations for that transition. Other interactions are covered by functional checks, not a claim of universally measured smoothness. Real-device Safari and live cloud-provider generation were not tested in this UI-only pass.

Evidence is local and ignored: `.impeccable/review/final/`, `.impeccable/review/landing/`, `.impeccable/review/motion/normal/` and `reduced/`. Earlier design-gate results below describe earlier builds and do not apply to this new Impeccable pass.

---

# Workspace redesign — 19 November 2026

This update replaces the previous single workspace panel with separate Studio, Library, Courses, and Package views. It expands the public page from two sections to four and preserves the established blue-black/cornflower palette, Epilogue and JetBrains Mono typography, arc mark and silk-folds hero. The added letters-assemble moment introduces the study tools; the existing word-highlight moment remains in the closing method section. Copy stays concrete and student-focused; no invented product metrics or customer endorsements were added.

Architecture and frontend-product-design specialists from project-architect guided the feature folders and separation of workspace state from presentation. Verification-delivery guided the browser regression checks and Python suite. See [frontend architecture](frontend-architecture.md).

Current verification:
- Production TypeScript/Vite build passed.
- Python regression suite: **47 passed**.
- Headless Edge workspace test passed: responsive Studio at 1440/1024/768/390, reader at 1440/390; package search; quiz feedback and study plan; reloadable package links; course creation; drafts retained across navigation; generation and polling; deletion confirm/cancel; login, logout and protected redirects; load failure/retry and empty library. API responses in this browser test are deterministic fixtures, not a live LLM integration.
- Screenshots inspected under `.taste-skill/workspace-qa/`. Final phone reader uses two rows of tabs to show every label.
- `git diff --check` passed.
- Dependency audit reports six existing toolchain advisories (five high, one moderate), including Vite 6.4.3. No major toolchain upgrade is bundled into this visual redesign.

Visual-gate waivers: existing two-line brand is intentional; hero answer buttons are quiz controls; React's root wrapper is structural; the two added product sections contain real rendered DOM interfaces rather than checker-recognized image/mock selectors. These are documented in `.taste-skill/waivers.json` and supported by visual inspection.

## Final visual status: GATE: OPEN 2 (rounds used up)

The skill's three-round finish gate stopped with two public-page findings:
1. `one-heading`: during intermediate desktop scroll positions, the checker treats the hero's large “3” statistic and the next section heading as competing headings.
2. `split-pair`: the product-tour preview retains a 560px maximum width and ends 68px short of its grid column's right edge at 1440px.

Four waivers matched: two-line brand, functional quiz controls, React root wrapper, and the product-tour's rendered DOM preview. The study-tools DOM-preview waiver was unused after the type moment was added. These waivers concern recognition/semantics, not suppressed layout defects.

The final gate checked the public page at desktop/phone widths and narrow 320px stress width. Nine nonblocking warnings remain, including scroll-reveal behavior, quiz answer button copy, small secondary method text, section spacing, navigation labels, and tab wrapping. The previous version's five-size layout/performance results below are historical; standalone five-size public layout and performance checks were not rerun for this expanded page. Authenticated product responsiveness was independently exercised at four widths by the browser regression test.

The earlier report below records the initial landing/authentication work, not the verification status of this redesign. Its performance numbers apply only to that earlier version. No deployment or real-device Safari check has been performed.

---

GATE: PASS

The design gate closed with no open failures and three documented waivers. The final responsive layout sweep reported no findings at 1440x900, 1024x768, 820x1180, 768x1024, and 390x844. Final follow-up changes defer session restoration to account/workspace routes and give the mobile method section clearance below the fixed navigation.

## Delivered behavior

- A public welcome page with an interactive study quiz preview, a subtle shader ground, and a study-method section.
- Dedicated registration and sign-in screens; real backend submission, visible labels, password visibility, field errors, pending states, and successful redirects to `/workspace`.
- Persistent, revocable sessions and private courses, packages, and PDF assets. Logout and expired-session handling return to public/authentication screens.
- Blue workspace accents and consistent typography while preserving the existing study-generation, library, quiz, and export tools.

## Design record

Kind: software. Main action: Create an account. Existing Cloud AI Study Agent name retained; no coined-name search needed.

Dealt palette: blue-black-cornflower; near-black surfaces and sky-blue actions suit a focused AI study tool. Pairing: Epilogue and JetBrains Mono, with system fallbacks. Hero: triptych, adapted to the real study preview. Ground: sky. Effect: silk-folds, with a pause control on desktop and a still state on phones/reduced motion. Moment: word-highlight on the study-method statement. No scene or stock photography.

The dealt navigation and close were simplified to the product's real destinations and a short, two-section page. Arc mark, solid buttons, equal edges, and space rhythm. No invented social proof, prices, customer counts, or performance claims.

Voice card: direct, helpful study instructions, concrete actions and real outputs; no unsupported claims. Visible-copy lint: 0 FAIL, 0 WARN.

## Gate waivers

1. `nav`: the brand deliberately has two lines. It is a wordmark, not a navigation label wrapping accidentally.
2. `copy-actions`: the two additional hero buttons are quiz answer choices in a functioning preview, not competing marketing calls to action.
3. `container-edges`: React requires the root wrapper; header and main inside it use the same content edges.

No open gate failures. The gate also reported nonblocking warnings for quiz answers not starting with verbs and being left aligned; the descriptive navigation label differing from the section headline; the word count including preview UI; the numeric hero fact appearing with the next section during an intermediate scroll; and compact preview/mobile text. Those choices retain normal product-interface conventions. Its unavailable-session-request warning was resolved by deferring session checks to account/workspace routes; the subsequent performance run recorded zero broken requests.

## Verification

- `npm run build`: PASS, TypeScript and Vite production build.
- `python -m pytest -q`: 47 passed. Authentication coverage includes signup/login/logout, salted password hashing, cookie attributes, expired/revoked sessions, private lists, cross-user reads/deletes/assets/course references, origin rejection, and attempt limiting.
- `git diff --check`: no whitespace errors.
- Design gate: PASS, 3 documented waivers.
- Responsive layout checker: no findings at all five sizes above, including headline stress checks. Final mobile header clearance was additionally inspected in the full-page screenshot.
- Performance: PASS, 0 FAIL / 0 WARN at 1440 and 390; three timing runs per size. About 190 KiB transfer, two font files, one peak live WebGL context, zero broken requests, layout shift 0.001 desktop / 0.000 mobile. Lab median LCP was about 212 ms; these CPU-browser measurements are not real-user field metrics.
- Desktop sign-in and mobile registration screenshots were inspected. Full browser-driven submission through a live backend and the signed-in workspace were not exercised in this visual run; server behavior is covered by the integration tests above. Real-device Safari and production HTTPS deployment remain unverified.

## Evidence

- [Public hero/share image](../frontend/public/share.jpg)
- Local full desktop capture: `.taste-skill/shots/final-1440.png`
- Local full mobile capture: `.taste-skill/shots/final-390.png`
- Authentication captures: `.taste-skill/shots/login-1440.png`, `.taste-skill/shots/register-390.png`
- All responsive captures: `.taste-skill/final-layout/`
- Performance details: `.taste-skill/performance.json`

Generated browser profiles and local check outputs are ignored by Git. No external photographs, stand-in frames, client media slots, assumed business facts, or external form endpoint are required. Authentication forms use the actual backend. The canonical domain remains to be configured when hosting is chosen.

## Running the update

Restart/rebuild the frontend and backend to load the changes. With the existing Docker setup, use `docker compose up --build`; for local development use the commands in the repository README. Backend startup applies the additive schema update. Existing records remain stored but unowned and are not automatically exposed to a newly created account. See [authentication setup](authentication.md) for migration and production cookie/origin configuration. Nothing was deployed.
