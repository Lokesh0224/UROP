# Git organization and validation review

Repository: `/home/l/UROP/civic-sense`
Branch: `main`
Date: 12 November 2026

The already implemented usability work was reviewed and partitioned into the eight requested local commits. No application source or test bytes were changed during this organization task. Cumulative index snapshots were used for precise staging of shared files, with original working files checked against SHA-256 fingerprints. No existing commits were amended, squashed, rebased or reset. No push was performed.

## Current validation (executed during this commit review)

- `npm test --prefix client`: 48 tests pass in three files.
- `npm test --prefix server`: 72 tests pass in three files, with `MONGOMS_SYSTEM_BINARY` pointing to a fresh temporary extraction from the already cached MongoDB archive. No dependency was installed and the existing broken cached executable was not replaced.
- `npm run build --prefix client`: pass, including TypeScript. Existing warning: minified client JavaScript bundle is about 540 kB before gzip.
- `npm run build --prefix server`: pass.
- Client and server TypeScript checks passed against each of the six cumulative intermediate implementation snapshots, independently of the final working tree.
- `git diff --check` and each `git diff --cached --check`: pass.
- Every staged version was inspected and scanned for sensitive filenames, private-key blocks, common credential/token patterns and credential-bearing URLs. No .env files, credentials, dependencies, build outputs, database dumps or temporary staging files were included. Retained screenshots were visually inspected and show synthetic QA data.
- `npm run lint --prefix client`: attempted; unavailable (`eslint: not found`). No dependency or ESLint configuration changes were made.

These results were rerun; they do not rely on the earlier implementation report. No new browser testing or Impeccable scan was performed for this Git-only task. The earlier critique, validation report and JPEGs are historical browser evidence from implementation, not new captures of every intermediate commit. In particular, support-desktop.jpg predates removal of the decorative unread notification dot. The earlier report's statement that no commit had been made refers to that implementation run; the local commits documented here were subsequently authorized.

## Grouping decisions

The requested count, order and messages were preserved. Related sample-data model/API safeguards accompany the trust presentation in commit 1 so that sample records have an end-to-end data contract. Authentication continuation and support focus stay together in commit 2. Keyboard location controls and their confirmation state stay together in commit 3. Helpers ship with their consuming implementation; regression tests remain separate in commit 7. Shared markup/style lines were staged in stages to keep JSX and imports coherent. All final application bytes match the original reviewed uncommitted implementation. No new application logic was introduced.

One trailing space in the archived critique frontmatter was normalized to pass the staged whitespace check; its content and scores were preserved. The original critique is included with commit 8 because it explains the findings and validation evidence. No unrelated files were found among the pending changes.

## Commit file manifest

### 1. `01cda19` — fix(landing): replace misleading live data with clearly labeled demo content

- [client/src/components/IssueCard.tsx](/home/l/UROP/civic-sense/client/src/components/IssueCard.tsx)
- [client/src/components/ReportIssueModal.tsx](/home/l/UROP/civic-sense/client/src/components/ReportIssueModal.tsx)
- [client/src/components/layout/TopNavbar.tsx](/home/l/UROP/civic-sense/client/src/components/layout/TopNavbar.tsx)
- [client/src/components/map/CivicMap.tsx](/home/l/UROP/civic-sense/client/src/components/map/CivicMap.tsx)
- [client/src/pages/Dashboard.tsx](/home/l/UROP/civic-sense/client/src/pages/Dashboard.tsx)
- [client/src/pages/IssueDetails.tsx](/home/l/UROP/civic-sense/client/src/pages/IssueDetails.tsx)
- [client/src/pages/Landing.tsx](/home/l/UROP/civic-sense/client/src/pages/Landing.tsx)
- [client/src/pages/MapPage.tsx](/home/l/UROP/civic-sense/client/src/pages/MapPage.tsx)
- [client/src/pages/Updates.tsx](/home/l/UROP/civic-sense/client/src/pages/Updates.tsx)
- [client/src/types/index.ts](/home/l/UROP/civic-sense/client/src/types/index.ts)
- [server/src/controllers/issue.controller.ts](/home/l/UROP/civic-sense/server/src/controllers/issue.controller.ts)
- [server/src/models/Issue.ts](/home/l/UROP/civic-sense/server/src/models/Issue.ts)
- [server/src/utils/seed.ts](/home/l/UROP/civic-sense/server/src/utils/seed.ts)

### 2. `39e4d18` — fix(auth): preserve user intent across login and registration flows

- [client/src/App.tsx](/home/l/UROP/civic-sense/client/src/App.tsx)
- [client/src/pages/Dashboard.tsx](/home/l/UROP/civic-sense/client/src/pages/Dashboard.tsx)
- [client/src/pages/IssueDetails.tsx](/home/l/UROP/civic-sense/client/src/pages/IssueDetails.tsx)
- [client/src/pages/Landing.tsx](/home/l/UROP/civic-sense/client/src/pages/Landing.tsx)
- [client/src/pages/Login.tsx](/home/l/UROP/civic-sense/client/src/pages/Login.tsx)
- [client/src/utils/authNavigation.ts](/home/l/UROP/civic-sense/client/src/utils/authNavigation.ts)

### 3. `eaf6a8d` — fix(a11y): improve keyboard navigation and accessible interactions

- [client/src/components/IssueCard.tsx](/home/l/UROP/civic-sense/client/src/components/IssueCard.tsx)
- [client/src/components/ReportIssueModal.tsx](/home/l/UROP/civic-sense/client/src/components/ReportIssueModal.tsx)
- [client/src/components/map/CivicMap.tsx](/home/l/UROP/civic-sense/client/src/components/map/CivicMap.tsx)
- [client/src/components/map/LocationPicker.tsx](/home/l/UROP/civic-sense/client/src/components/map/LocationPicker.tsx)
- [client/src/index.css](/home/l/UROP/civic-sense/client/src/index.css)
- [client/src/pages/Landing.tsx](/home/l/UROP/civic-sense/client/src/pages/Landing.tsx)
- [client/src/pages/Login.tsx](/home/l/UROP/civic-sense/client/src/pages/Login.tsx)
- [client/src/pages/MapPage.tsx](/home/l/UROP/civic-sense/client/src/pages/MapPage.tsx)

### 4. `97a3711` — fix(map): synchronize issue selection with active filters

- [client/src/pages/Landing.tsx](/home/l/UROP/civic-sense/client/src/pages/Landing.tsx)
- [client/src/pages/MapPage.tsx](/home/l/UROP/civic-sense/client/src/pages/MapPage.tsx)
- [client/src/utils/mapSelection.ts](/home/l/UROP/civic-sense/client/src/utils/mapSelection.ts)

### 5. `491fb8b` — fix(responsive): resolve mobile layout overlaps and navigation issues

- [client/src/index.css](/home/l/UROP/civic-sense/client/src/index.css)
- [client/src/pages/Landing.tsx](/home/l/UROP/civic-sense/client/src/pages/Landing.tsx)
- [client/src/pages/Login.tsx](/home/l/UROP/civic-sense/client/src/pages/Login.tsx)
- [client/src/pages/MapPage.tsx](/home/l/UROP/civic-sense/client/src/pages/MapPage.tsx)

### 6. `d613e37` — refactor(landing): simplify AI messaging and improve civic-focused content

- [client/src/pages/Landing.tsx](/home/l/UROP/civic-sense/client/src/pages/Landing.tsx)

### 7. `a69173e` — test: add regression coverage for authentication, maps and reporting workflows

- [client/src/utils/authNavigation.test.ts](/home/l/UROP/civic-sense/client/src/utils/authNavigation.test.ts)
- [client/src/utils/mapSelection.test.ts](/home/l/UROP/civic-sense/client/src/utils/mapSelection.test.ts)
- [server/src/tests/sampleProvenance.test.ts](/home/l/UROP/civic-sense/server/src/tests/sampleProvenance.test.ts)

### 8. docs: add usability validation report and browser testing evidence

- [.impeccable/critique/2026-11-12T13-22-02Z__client-src-pages-landing-tsx.md](/home/l/UROP/civic-sense/.impeccable/critique/2026-11-12T13-22-02Z__client-src-pages-landing-tsx.md)
- [.impeccable/validation/usability-fixes.md](/home/l/UROP/civic-sense/.impeccable/validation/usability-fixes.md)
- [.impeccable/validation/landing-desktop.jpg](/home/l/UROP/civic-sense/.impeccable/validation/landing-desktop.jpg)
- [.impeccable/validation/landing-390.jpg](/home/l/UROP/civic-sense/.impeccable/validation/landing-390.jpg)
- [.impeccable/validation/support-desktop.jpg](/home/l/UROP/civic-sense/.impeccable/validation/support-desktop.jpg)
- [.impeccable/validation/git-commit-review.md](/home/l/UROP/civic-sense/.impeccable/validation/git-commit-review.md)
