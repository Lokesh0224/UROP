# Backend notes

## Duplicate checks and the AI scoring service

Run the Python scoring service separately from the backend. It listens on
loopback at `http://127.0.0.1:8000` by default and must not be called directly
from a browser. Configure `AI_SERVICE_URL` and `AI_REQUEST_TIMEOUT_MS` in the
backend environment if needed. Duplicate-check thresholds, candidate radius,
candidate limit, and the minimum description length are configurable in
`.env.example`. The initial MiniLM thresholds came from a small synthetic test
and are not calibrated; tune them against real labeled data before relying on
them operationally.

`POST /api/issues/check-duplicates` is read-only. If the AI service times out,
is unreachable, returns an HTTP error, or sends an invalid response, the
endpoint responds with `aiStatus: "unavailable"` and `tier: "none"`. The
frontend can continue with normal issue creation; an AI outage does not block
issue creation.
