# AP-Needs deployment

Deployed on Vercel Hobby on 17 November 2026:

| Component | Production URL | Vercel project root |
| --- | --- | --- |
| Frontend | https://ap-needs.vercel.app | `client` |
| Government portal | https://ap-needs.vercel.app/government/login | `client` |
| Backend API | https://civic-sense-api.vercel.app/api | `server` |
| AI scoring | https://civic-sense-ai-kappa.vercel.app | `ai-service` |

MongoDB Atlas retains the existing government account. No demo records are
inserted by startup or deployment. Photos upload directly to Cloudinary using
short-lived signed parameters from authenticated backend endpoints. Government
evidence assets are verified against Cloudinary before resolution.

AI endpoints require the shared service bearer key. Vercel builds bundle MiniLM
with CPU-only PyTorch; inference does not depend on a running laptop.

## Remaining account configuration

The account owner added `https://civic-sense-web.vercel.app` to the Google OAuth
web client's **Authorized JavaScript origins**. A fresh browser check loaded the
Google sign-in iframe without the previous origin rejection. A complete Google
account sign-in still needs the account owner's check. Email/password login does
not depend on this Google setting.
If Geoapify has referrer/origin restrictions, allow the same frontend origin.

## Verification

- Backend and frontend production builds passed.
- Backend suite: 294 tests passed, plus the additional signed-ticket test passed.
- Frontend suite: 311 tests passed, plus two direct-upload tests passed.
- AI suite: 18 tests passed; the opt-in local real-model test was skipped.
- Live AI model health and inference passed, including rejecting unauthenticated requests.
- Live backend health, Atlas connection, empty feeds, government-role access,
  signed evidence upload, and Cloudinary asset lookup passed.
- The uploaded smoke-test image was removed; no test reports or users were created.
- Government password login still needs the account owner's check; credentials
  were not available in the local environment for an automated login test.

These deployments were created from the local workspace with Vercel CLI. The
source changes remain local until committed and pushed. Projects are connected
to the GitHub repository with their respective root directories configured.
Before relying on automatic Git deployments, commit and push the deployment
changes so GitHub builds the same source. Never commit `.env` files.

## Public address update

`ap-needs.vercel.app` is attached to the frontend project as a production domain
and follows future production deployments. The original
`civic-sense-web.vercel.app` address has been removed and returns 404. The
frontend Vercel project is now named `ap-needs`. Add
`https://ap-needs.vercel.app` to Google OAuth authorized JavaScript origins
and any Geoapify origin restrictions before relying on these integrations
on the new address. Browser login sessions are separate for each origin.
