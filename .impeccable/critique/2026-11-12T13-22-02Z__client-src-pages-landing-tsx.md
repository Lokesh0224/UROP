---
target: critique this interface and prioritize what to fix
total_score: 21
max_score: 40
na_heuristics:
p0_count: 0
p1_count: 3
target_identity: "file:/home/l/UROP/civic-sense/client/src/pages/Landing.tsx"
target_fingerprint: "sha256:670851f246cf8dd4b22b400fd14fa932ed1168de676a235da9db864fb7fc1ff9"
target_path: /home/l/UROP/civic-sense/client/src/pages/Landing.tsx
timestamp: 2026-11-12T13-22-02Z
slug: client-src-pages-landing-tsx
---
Method: dual-agent (A: /root/design_review · B: /root/evidence_review)

Target: client/src/pages/Landing.tsx, with public sign-in handoff. Desktop and 390px mobile browser inspection; protected reporting source-only. No P0 demonstrated.

Design specificity: Civic-specific substance inside a familiar SaaS marketing shell. Chennai locations, duplicate consolidation and complaint lifecycle are useful identity; repeated AI badges and floating rounded cards weaken the focus on citizen action.

Overall: Visually coherent, but credibility and continuity need fixing before cosmetic refinement.

Nielsen heuristic scores (provisional; incomplete authenticated runtime coverage):
| Heuristic | Score /4 | Main issue |
|---|---:|---|
| System status | 2 | Sample activity presented as live |
| Real-world language | 3 | Technical AI terminology |
| User control | 2 | Login loses action context and lacks home path |
| Consistency | 2 | Sign Up opens Sign In |
| Error prevention | 1 | noValidate without equivalent sign-in checks |
| Recognition | 3 | Clear reporting CTA; intent lost at login |
| Efficiency | 2 | No continuation of intended action |
| Minimalism | 3 | Repeated AI explanations |
| Error recovery | 2 | No visible password recovery |
| Help | 1 | Placeholder help/privacy links |
| Total | 21/40 | Significant usability improvements needed |

Working: Clear hero and green reporting CTA; concrete duplicate-report example explains supporting existing issues; lifecycle provides a useful model of what follows submission.

Priority fixes:
1. P1: Make demonstrations and trust claims honest. Landing.tsx:441,447,1030 onward and 1236 present static examples as a live verified feed and hardcode identical 70% progress. Label sample data prominently or connect real records with freshness/provenance. Verify the 15,000+ citizen claim. Footer privacy, security and help links at 599–618 all point to #about; provide real destinations before inviting location/photo disclosure. Suggested command: impeccable clarify, then harden.
2. P1: Preserve intent through authentication. Landing.tsx:108,225,1246,1253 routes Sign Up, Report and issue actions to generic login; Login.tsx defaults to signin, App.tsx redirects to dashboard. Carry mode and intended action/issue and resume it after authentication. Explain why sign-in is needed. Suggested command: impeccable onboard.
3. P1: Restore keyboard access. Landing.tsx:1143 clickable marker divs lack button semantics; filters lack aria-pressed. Login.tsx:153 excludes password reveal from tab order and :337 removes input outlines. Use buttons, selected-state semantics and visible focus. Suggested command: impeccable harden.
4. P2: Keep filtered markers and details consistent. Landing.tsx:1090–1095 filters markers separately from activeIssue. Browser selecting Sanitation left pothole details visible. Select the first matching record or clear details; handle empty results. Suggested command: impeccable harden.
5. P2: Recompose mobile map previews. At 390px, AI/routing cards overlap pothole content and preview bottom navigation overlaps the map. Stack supporting cards and protect map/detail reading space. Suggested command: impeccable adapt.

Cognitive load: Hero is clear; desktop header offers seven actions, including redundant auth choices, and explorer has five category filters. Repeated AI sections add more burden than category count. Simplify the narrative to report/support, responsible recipient, and follow-up; move embeddings/model terminology into secondary material.

Emotional journey: Local relevance gives agency; duplicate consolidation reassures. The generic Welcome back handoff interrupts action. Submission and closure were not observed.

Personas: Jordan may mistake examples for actual municipal activity and lose reporting context. Sam cannot keyboard-select markers or normally tab to password reveal. Casey encounters mobile overlaps and a lengthy explanation before completion.

Minor: Mobile menu lacks aria-expanded; decorative cards skip heading levels; login mode switches handle entered values inconsistently. No visible password-recovery path. Technical model terms and Complaint Dossier should use everyday language.

Detector: detect --json client/src returned [] (exit 0), zero rules/files or false positives. It did not detect the observed semantic and interaction defects. No overlay: documented browser evaluation was read-only; screenshots/DOM/source were the fallback.

Questions to consider: What evidence can the product substantiate today? Should the first success be a new report or support for an existing issue?
