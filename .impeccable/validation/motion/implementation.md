# Civic Sense motion implementation and validation

Date: 2026-11-12. Base commit: cf48634. Changes remain uncommitted; no push performed.

## Scope and interaction changes

| Feature | Before | After |
| --- | --- | --- |
| Report submission | Submission returned to the dashboard without a durable receipt. | Pending button and synchronous duplicate-request guard; only a confirmed backend response reveals a drawn green check, actual report ID and View report action. Failure retains the draft and permits retry. |
| Duplicate support | Short-lived success feedback. | Confirmed support receipt with the actual issue reference; no invented new complaint or progress. |
| Upvotes | Independent button implementations and limited feedback. | Shared pending, confirmed, already-voted, quota and read-only states; confirmed count transition, brief green ripple and scale feedback. Accessible inline errors and retry; rapid requests guarded. |
| Maps | Immediate selection/detail changes. | Brief selected-marker emphasis and keyed detail entrance; filter-derived selection remains authoritative. No animation across every marker. |
| Dashboard | Loading text and abrupt card/empty-state changes. | Skeletons during real fetches, restrained hover/focus and empty-state feedback. No fabricated status transitions. |
| Navigation and landing | Abrupt route changes; repeated attention effects. | Short route opacity entrance, hero entrance, bounded section reveals and marker feedback. Civic copy and sample labels preserved. |

CSS tokens centralize 150/240/330/480 ms durations and easing. No dependencies were added. Backend APIs, schemas, authentication and duplicate detection were not changed. The create-report callback now returns the existing server issue so its ID can be displayed.

## Files changed

Existing files:
- client/src/components/IssueCard.tsx
- client/src/components/ReportIssueModal.tsx
- client/src/components/layout/MainLayout.tsx
- client/src/components/map/CivicMap.tsx
- client/src/main.tsx
- client/src/pages/Dashboard.tsx
- client/src/pages/IssueDetails.tsx
- client/src/pages/Landing.tsx
- client/src/pages/MapPage.tsx

New files:
- client/src/components/IssueSkeleton.tsx
- client/src/components/SubmissionReceipt.tsx
- client/src/components/UpvoteButton.tsx
- client/src/components/motionFeedback.test.tsx
- client/src/hooks/useConfirmedAction.ts
- client/src/hooks/useSectionReveals.ts
- client/src/styles/motion.css
- client/src/utils/confirmedAction.ts
- client/src/utils/confirmedAction.test.ts
- .impeccable/validation/motion/implementation.md
- .impeccable/validation/motion/submission-390.jpg

## Automated validation

- Client: 63 tests passed across 5 files, including 15 new tests for pending/confirmed/error state, rapid requests, retry, disposal and stale completion, real receipt IDs, accessible static receipts, disabled sample/quota/voted actions and loading semantics.
- Server: 72 tests passed across 3 files. Used the already-cached MongoDB archive extracted into a temporary QA directory because the existing cached executable was truncated. No dependency installation or repository configuration change.
- Client production build: passed TypeScript and Vite. JS 544.44 kB, gzip 159.93 kB; CSS 68.16 kB, gzip 16.54 kB. Existing warning for the JS chunk exceeding 500 kB remains.
- Server production build: passed TypeScript.
- Impeccable detect on client/src: empty findings array.
- ESLint: unavailable; the existing script fails with `eslint: not found`. No installation or configuration changes made.
- git diff --check: passed.

## Browser evidence

Exercised an isolated local frontend and backend with disposable accounts and real API responses. A temporary fault proxy delayed mutations or returned HTTP 503 for selected attempts. This did not modify application backend code. Request logs showed one mutation for each rapid double-click attempt.

- Authenticated through the UI from an issue support action and returned to its intended issue.
- Upvote: observed pending state without count change, then confirmed Upvoted/count=1/disabled state after a real response. Keyboard Enter failure retained count=0, announced error and restored focus; Space retry succeeded. Navigation during a pending action did not apply a stale local completion.
- Report: delayed double-click submission issued one request. Injected failure retained the review draft, showed an error and enabled retry, with no receipt. Successful retry displayed actual ID `6af5cb7a1202e20fdb79253a`; View report opened that exact issue route.
- Final receipt confirmation used actual ID `6af5cc5d1202e20fdb792554`. Heading received focus, reverse Tab remained inside the dialog, and Done returned to the dashboard. The dialog uses a portal to avoid inherited layout spacing shifting its scrim.
- Landing: visible keyboard navigation from Sanitation to Water leaks displayed a green focus outline; Enter updated the selected sample details. Labels remained explicit sample content.
- Map: Critical filter with no matching issues removed issue detail actions. Existing filter-selection regression tests also passed.
- At 360, 390, 414, 768 and 1280 px: measured receipt, dashboard and landing without horizontal overflow. Dashboard vote controls were not clipped. Receipt scrim started at the viewport top and controls fit within an 844 px viewport height. The final batch corrected narrow card footer wrapping and modal overlay offset.
- Screenshot: [390 px confirmed receipt](submission-390.jpg). This is disposable local QA data, not municipal production data.

## Accessibility and performance

States use text, semantic buttons, aria-busy, status/error announcements and a focused receipt heading; animation is supplementary. Existing focus containment is retained. Reduced-motion CSS removes spatial and decorative animation, leaves a complete checkmark and static skeleton, and disables reveal movement. Observer listeners and asynchronous subscriptions are cleaned up; late completions are invalidated. Reveals are bounded and default to visible content.

Most effects use transform and opacity. The small checkmark uses stroke-dashoffset. Pending indicators animate only while requests are pending. No motion library, perpetual decorative particle system or per-frame JavaScript loop was added. Compared with the earlier baseline build, JS increased about 4 kB minified and 1.8 kB gzip. No device performance trace was collected.

## Limits and unfinished verification

- Browser controls could not emulate the operating system reduced-motion preference. Loaded CSS fallback rules and readable static receipt rendering were checked; actual preference-enabled browser behavior remains unverified.
- Unvote is unsupported by the existing one-way backend. Already-voted controls remain disabled; no new reverse operation was introduced.
- No municipal status changes were simulated. There is no new live status source; existing status meaning is preserved.
- Google OAuth, camera, microphone, photo upload and OS geolocation were not exercised in this pass. Reporting used coordinate inputs and skipped the optional photo.
- No physical-device, screen-reader or GPU/frame-rate profiling was performed. Desktop browser viewport checks are not a substitute for these.
- Existing JS bundle warning and unavailable ESLint remain. Modal exit animation and animated card expansion were not introduced because these flows do not expose a corresponding retained exit/expansion state.

## Assessment and proposed commit boundaries

The highest-value actions now distinguish waiting, failure and confirmed success visibly and accessibly. Real IDs, no optimistic success and disabled sample actions preserve trust. Mobile measurements and keyboard interaction checks support review readiness, subject to the reduced-motion and device limitations above.

Recommended dependency-ordered commits (not created):
1. `feat(motion): add accessible shared motion primitives` — action store, hooks, stylesheet and import.
2. `feat(reporting): add confirmed submission receipts` — receipt, modal and dashboard callback contract.
3. `feat(upvotes): add confirmed vote feedback and recovery` — shared button and card/detail integrations.
4. `feat(ui): add restrained map, route and landing transitions` — route/map/landing integrations and loading skeletons; include remaining dashboard wiring here.
5. `test(motion): cover confirmed actions and accessible fallbacks` — two focused test files.
6. `docs: record motion validation and browser evidence` — this report and screenshot.

Some files span these boundaries; stage by hunk and keep imports with their dependencies. No commit or push is authorized for this motion milestone until review.
