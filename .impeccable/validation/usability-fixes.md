# Civic Sense usability fixes — 12 November 2026

All five findings were implemented in priority order, retaining the green Civic Sense identity. No commit or push was made.

## Before and after

| Finding | Before | After | Evidence |
|---|---|---|---|
| Trust | Static examples appeared verified/live, with fabricated progress, citizen counts and municipal dispatch. Database samples looked like complaints. | Fictional examples labeled; unsupported statistics, progress and integration promises removed. Matching details made secondary. Seeded samples carry isSample, including known legacy demo accounts at startup. Samples are read-only, cannot consume support quota, and cannot be suggested as duplicates of resident complaints. | Browser labels in landing and feed; four database tests for provenance, preservation of residents, quota and duplicate protection. |
| Authentication | Report and Sign Up opened generic sign-in; issue context disappeared. | URL preserves registration mode and an allowlisted destination through reload, sign-in and signup. Reporting resumes in its modal; an issue action resumes that exact issue. Support requires an explicit confirmation click/keypress, not an automatic upvote. | Browser registration resumed reporting; failed-password retry returned to requested issue and focused support. Keyboard upvote observed as Upvoted 1. Fourteen continuation/security tests. |
| Keyboard | Click-only markers, excluded password reveal, suppressed input focus, pointer-dependent location selection, no modal focus containment. | Semantic marker/list buttons and selected state; visible focus; skip link; menu expanded state; connected labels; keyboard password reveal; focus trap/Escape/restore. Coordinates and map-center control provide keyboard location selection. Geolocation is explicit, with a visible failure rather than a silently selected fallback. | Enter/Space filters and markers; password tab order and reveal; computed outline; reverse-tab containment and Escape; completed report using accessible controls without camera/location permission. |
| Filter consistency | Sanitation retained pothole details; authenticated severity filtering had the same stale-selection pattern. | Details derive from visible results and clear when empty; authenticated map center follows selection. | Browser Sanitation/Water details match their filters. Medium replaces High details; empty Critical results have no View action. Five selection tests. |
| Mobile | Floating cards and fixed navigation covered maps; Google login could crowd its card. | Map introduction, plotting area and summary are in normal flow. Landing quick actions no longer overlay content. Labels wrap; controls have larger targets; login fits phone widths. Authenticated map reserves bottom-navigation space. | Landing measured at 360/390/414/768/1280px with no horizontal overflow; login fits 360/390/414px. Successful desktop and 390px hero captures retained. |

Placeholder privacy/help links now lead to factual guidance, including actual report/photo visibility and absent support/policy processes. Fabricated municipal notifications and unread badge were removed; Updates now explains that notifications are not connected.

## Final checks

- Client: **48/48 tests pass** (29 existing, 14 auth continuation, 5 map selection).
- Server: **72/72 tests pass** (68 existing, 4 sample provenance/protection).
- Both production builds and TypeScript checks pass.
- `git diff --check` passes.
- Impeccable detector over `client/src`: `[]`, zero mechanical findings. This does not establish accessibility compliance.
- `npm run lint --prefix client` was attempted but is **blocked**: the existing script calls ESLint, which is not installed. No unrelated lint-tooling dependencies were added.
- Existing Vite warning remains: JS bundle about 540 kB before gzip.
- Initial database tests failed because the cached MongoDB executable was truncated and crashed with SIGSEGV. A fresh temporary extraction from the existing cached archive enabled the complete server suite and isolated browser backend. The sample tests explicitly await the geospatial index to avoid a setup race.

## Actual browser coverage

Testing used a separate localhost frontend/backend with disposable in-memory MongoDB, synthetic accounts and synthetic complaints. No authentication bypass was used.

1. Public Sign Up mode; Report handoff; pending report survives reload.
2. Registration returns to the open report form.
3. Incorrect-password error followed by successful retry returns to the exact requested issue with support intent.
4. Explicit keyboard support changes the complaint to Upvoted 1.
5. Complete photo-skipped reporting: coordinate selection, address, category/label/description/severity, review, duplicate check, submission, modal close, action-query consumption and feed entry.
6. Category and authenticated severity filters, including empty results.
7. Enter/Space marker controls, password reveal, modal focus containment/Escape, desktop composition and responsive width measurements.

Google OAuth, camera capture, photo upload, physical devices, screen-reader announcements, high-contrast mode and full WCAG conformance were **not verified**. Some screenshot captures were unavailable after navigation/resize; successful captures are retained. A later attempt to repeat exact mobile dialog geometry did not complete after the temporary backend stopped and is not counted as a passed geometry assertion. The earlier authenticated report and support flows did complete.

## Updated usability assessment

All five findings are addressed in the exercised paths. Provenance replaces fabricated civic activity; actual signup/login/report/support runs demonstrate task continuity; keyboard and filter behavior have direct browser evidence; responsive containment has measured evidence. The page is shorter, keeps the original hero/map/green identity, and makes technical matching detail secondary.

This is a targeted implementation reassessment, not a new independently scored critique or full accessibility audit. The original 21/40 score is not replaced by an unsupported number.

The product still lacks municipal integration, repair updates, a published privacy/retention policy, monitored support and account recovery. The interface discloses these limits. Report APIs expose reporter name/email, and uploaded images have shareable URLs; guidance states this. This change does not introduce a different privacy model.

## Captures

- [Desktop landing](landing-desktop.jpg)
- [390px landing](landing-390.jpg)
- [Authenticated support](support-desktop.jpg)

## Files changed

- [client/src/App.tsx](/home/l/UROP/civic-sense/client/src/App.tsx)
- [client/src/components/IssueCard.tsx](/home/l/UROP/civic-sense/client/src/components/IssueCard.tsx)
- [client/src/components/ReportIssueModal.tsx](/home/l/UROP/civic-sense/client/src/components/ReportIssueModal.tsx)
- [client/src/components/layout/TopNavbar.tsx](/home/l/UROP/civic-sense/client/src/components/layout/TopNavbar.tsx)
- [client/src/components/map/CivicMap.tsx](/home/l/UROP/civic-sense/client/src/components/map/CivicMap.tsx)
- [client/src/components/map/LocationPicker.tsx](/home/l/UROP/civic-sense/client/src/components/map/LocationPicker.tsx)
- [client/src/index.css](/home/l/UROP/civic-sense/client/src/index.css)
- [client/src/pages/Dashboard.tsx](/home/l/UROP/civic-sense/client/src/pages/Dashboard.tsx)
- [client/src/pages/IssueDetails.tsx](/home/l/UROP/civic-sense/client/src/pages/IssueDetails.tsx)
- [client/src/pages/Landing.tsx](/home/l/UROP/civic-sense/client/src/pages/Landing.tsx)
- [client/src/pages/Login.tsx](/home/l/UROP/civic-sense/client/src/pages/Login.tsx)
- [client/src/pages/MapPage.tsx](/home/l/UROP/civic-sense/client/src/pages/MapPage.tsx)
- [client/src/pages/Updates.tsx](/home/l/UROP/civic-sense/client/src/pages/Updates.tsx)
- [client/src/types/index.ts](/home/l/UROP/civic-sense/client/src/types/index.ts)
- [client/src/utils/authNavigation.test.ts](/home/l/UROP/civic-sense/client/src/utils/authNavigation.test.ts)
- [client/src/utils/authNavigation.ts](/home/l/UROP/civic-sense/client/src/utils/authNavigation.ts)
- [client/src/utils/mapSelection.test.ts](/home/l/UROP/civic-sense/client/src/utils/mapSelection.test.ts)
- [client/src/utils/mapSelection.ts](/home/l/UROP/civic-sense/client/src/utils/mapSelection.ts)
- [server/src/controllers/issue.controller.ts](/home/l/UROP/civic-sense/server/src/controllers/issue.controller.ts)
- [server/src/models/Issue.ts](/home/l/UROP/civic-sense/server/src/models/Issue.ts)
- [server/src/tests/sampleProvenance.test.ts](/home/l/UROP/civic-sense/server/src/tests/sampleProvenance.test.ts)
- [server/src/utils/seed.ts](/home/l/UROP/civic-sense/server/src/utils/seed.ts)

Temporary QA config, processes and extraction were removed. Browser viewport overrides were reset and the QA tab closed. Original user-running services were not stopped.
