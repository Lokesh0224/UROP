# AP-Needs

AP-Needs is a civic-issue reporting app. Before an authenticated report is created, the Node backend checks for nearby reports with the same category and label, and can ask a local Python service to compare their descriptions. The check is fail-open: if it finds no likely match or the scoring service is unavailable, the report proceeds to normal creation.

## Duplicate-check flow

```text
User submits report
        |
        v
POST /api/issues/check-duplicates
        |
        v
MongoDB $near: within 100 m, exact category AND label; no status filter
        |
        +-- no candidates --------------------------> create directly
        |
        +-- candidates -> Node sends descriptions only to Python scorer
                              |
                              +-- none / low -------> create directly
                              +-- medium -----------> user chooses upvote or submit as new
                              +-- high -------------> upvote a match
                                                   or submit only if every match
                                                   is quota-exhausted; own/already-
                                                   upvoted matches block submission
```

The issue model has no status field, so the candidate query does not filter by status. Scores are cosine similarities used by the backend to choose tiers; the client does not show them as probabilities.

## Prerequisites and local services

- Node.js and npm for the backend and frontend.
- Python 3.10 or newer for the scoring service.
- MongoDB for persistent data. Development can fall back to temporary MongoDB Memory Server. Production requires a reachable `MONGODB_URI` and never falls back to temporary storage.
- The default MiniLM model is downloaded the first time the AI service starts unless it is already cached or a local model path is configured.

Install the Node dependencies once from the repository root:

```sh
npm run install:all
```

Run each service in its own terminal, from the repository root.

**Terminal 1 — AI scoring service**

```sh
cd ai-service
python3 -m venv .venv
. .venv/bin/activate
python -m pip install -r requirements.txt
uvicorn app:app --host 127.0.0.1 --port 8000
```

**Terminal 2 — backend**

```sh
npm run dev --prefix server
```

**Terminal 3 — frontend**

```sh
npm run dev --prefix client
```

The frontend Vite server listens on port 3000 and proxies `/api` requests to the backend on port 5000. Set the Google OAuth client IDs in the frontend and backend environments when using Google sign-in. Local scoring listens on loopback. A separately hosted service requires `AI_SERVICE_API_KEY` on both the backend and AI deployment.

## Environment variables

Defaults below are from the current source. Backend settings belong in the backend process environment (commonly `server/.env`), AI settings in the AI-service process environment, and `VITE_*` settings in the client environment (commonly `client/.env`).

| Variable | Default | Meaning |
| --- | --- | --- |
| `PORT` | `5000` | Backend HTTP port. |
| `MONGODB_URI` | Development only: temporary MongoDB fallback. Required and fail-closed in production. | MongoDB connection string for persistent storage. |
| `JWT_SECRET` | Source-defined fallback when unset. | Secret used to sign and verify session tokens. |
| `GOOGLE_CLIENT_ID` | Unset. | Google OAuth client ID used by the backend to verify sign-in credentials. |
| `AI_SERVICE_URL` | `http://127.0.0.1:8000` | Base URL for the Python scoring service. |
| `AI_REQUEST_TIMEOUT_MS` | `5000` | Backend timeout for a scoring request, in milliseconds. |
| `DUP_HIGH_THRESHOLD` | `0.80` | Similarity strictly above this value is classified high. |
| `DUP_MEDIUM_THRESHOLD` | `0.65` | Similarity strictly above this value and at or below the high threshold is classified medium. Must be below `DUP_HIGH_THRESHOLD`. |
| `DUPLICATE_RADIUS_METERS` | `100` | Maximum distance for candidate reports. |
| `DUPLICATE_MAX_CANDIDATES` | `20` | Maximum candidate reports sent for scoring. |
| `MIN_DESCRIPTION_LENGTH` | `25` | Minimum trimmed description length accepted by the backend. Keep this aligned with the client’s `MIN_DESCRIPTION_LENGTH` constant. |
| `VITE_GOOGLE_CLIENT_ID` | Source-defined sample fallback. | Google OAuth client ID used by the frontend. Set this to the project’s OAuth client ID. |
| `VITE_API_URL` | Unset: localhost uses `http://localhost:5000`; other hosts use the current origin. | Optional backend base used to resolve uploaded-image URLs. API requests use `VITE_API_BASE_URL`, defaulting to `/api`. |
| `EMBEDDING_MODEL_PATH` | `sentence-transformers/all-MiniLM-L6-v2` | Hugging Face model name or local model directory loaded by the AI service. |
| `MAX_DESCRIPTION_LENGTH` | `2000` | Maximum number of characters allowed per description by the AI service. |
| `MAX_CANDIDATES` | `50` | Maximum number of candidate descriptions accepted by the AI service. |
| `RUN_REAL_MODEL_TEST` | Unset; the real-model test is skipped unless set to `1`. | Opts into the AI test that loads the actual model. |

`VITE_API_BASE_URL` configures API requests (include `/api`), and `VITE_API_URL` configures legacy relative image URLs. Cloudinary images use their absolute HTTPS URLs.

## Backfill legacy coordinates

The backfill repairs issue locations whose scalar latitude and longitude are present but whose GeoJSON `type` or `[longitude, latitude]` coordinates are missing or inconsistent. Those GeoJSON fields are needed by the geospatial `$near` query. Documents without valid scalar coordinates are skipped.

The script requires `MONGODB_URI` in its process environment and connects directly to that database; it does not use the backend's in-memory fallback. Export the URI in the terminal that runs the command. First make a separate backup of the database. Then run a dry-run from the repository root; without flags, the command reports counts and does not write data:

```sh
npm run backfill:coordinates --prefix server
```

After reviewing the dry-run and taking a database backup, apply the changes:

```sh
npm run backfill:coordinates --prefix server -- --apply
```

The apply run writes a `backfill-coordinates-*.json` file in the server working directory containing the IDs of updated issues. Keep the file. To roll those issues back to the legacy state with empty GeoJSON coordinates, pass that file to:

```sh
npm run backfill:coordinates --prefix server -- --rollback ./backfill-coordinates-<timestamp>.json
```

The rollback file stores updated IDs, not copies of the previous coordinate values. The rollback command clears coordinates for those IDs; a database backup is needed to restore exact prior values.

## Tests and builds

Install AI test requirements in the service virtual environment once with `ai-service/.venv/bin/python -m pip install -r ai-service/requirements-dev.txt`, then run:

```sh
ai-service/.venv/bin/pytest
npm test --prefix server
npm run build --prefix server
npm test --prefix client
npm run build --prefix client
```

The server and client test scripts use Vitest; the AI-service suite uses pytest. If `mongodb-memory-server` cannot start `mongod` on a machine, set `MONGOMS_SYSTEM_BINARY` to a working local `mongod` executable before running the server tests, for example `MONGOMS_SYSTEM_BINARY=/path/to/mongod npm test --prefix server`.

## Known limitations

- Similarity values are cosine similarities, not probabilities.
- The `0.80` and `0.65` thresholds came from a small synthetic test and are uncalibrated.
- The model cannot reliably distinguish near-identical sentences that differ by one word (for example, first/second or north/south) or by numbers, and it handles negation poorly.
- The model and current evaluation examples are English-focused.
- Category and label must match by exact string. Free-text `Other` categories or labels therefore rarely match.
- If a user upvotes an existing report instead of creating a new one, the photo uploaded in Step 1 stays on disk.
- The AI service requires bearer authentication when `AI_SERVICE_API_KEY` is set; Vercel deployments refuse requests if it is missing. Keep unauthenticated local instances on loopback.
- If the AI service is down or the duplicate check fails, issue submission proceeds.

## Persistent photo storage with Cloudinary

New citizen photos and government evidence can be stored in Cloudinary instead
of the backend's local filesystem. In the backend environment, set:

```dotenv
UPLOAD_STORAGE=cloudinary
CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret
```

Create a Cloudinary account and copy these values from its Console / API Keys.
Keep the API secret in the backend environment only; never use a `VITE_` prefix
or commit credentials. Restart the backend after changing its environment.
Uploads return HTTPS image URLs that are saved in MongoDB and displayed directly
by the frontend. Cloud storage failures return an upload error rather than
falling back to local disk. Government resolution evidence is checked against
an existing asset in the configured cloud and the application's evidence folder.

Without `UPLOAD_STORAGE=cloudinary`, the existing local upload flow remains
available for development. Existing local files are not automatically migrated;
keep them until a separate migration has uploaded them and updated database URLs.
The frontend requests an authenticated upload signature, then sends the photo
directly to Cloudinary without forwarding its application session token. This
avoids passing photo bytes through Vercel Functions.


## Vercel deployment

Deploy the repository as three projects, with Root Directory set respectively to
`client`, `server`, and `ai-service`. Their checked-in `vercel.json` files select
Vite, Express, and FastAPI. Use the Hobby plan and free generated domains.

The backend requires `MONGODB_URI`, `JWT_SECRET`, the Cloudinary settings above,
`GOOGLE_CLIENT_ID`, `AI_SERVICE_URL`, `AI_SERVICE_API_KEY`, and
`AI_REQUEST_TIMEOUT_MS=120000`. The AI deployment requires the same service key,
`EMBEDDING_MODEL_PATH=models/all-MiniLM-L6-v2`, `VERCEL_SUPPORT_LARGE_FUNCTIONS=1`,
`HF_HUB_OFFLINE=1`, `TRANSFORMERS_OFFLINE=1`, `TOKENIZERS_PARALLELISM=false`, and
`OMP_NUM_THREADS=1`. The AI build downloads and bundles MiniLM; runtime inference
uses CPU-only PyTorch and does not download model weights on cold starts.

The frontend requires `VITE_API_BASE_URL=https://<backend-domain>/api`,
`VITE_API_URL=https://<backend-domain>`, `VITE_GOOGLE_CLIENT_ID`, and optionally
`VITE_GEOAPIFY_API_KEY`. Add the frontend's HTTPS origin to the existing Google
OAuth web client's authorized JavaScript origins and Geoapify's origin/referrer
restrictions. Frontend environment changes require a new build.

No startup path or application command inserts demo accounts or reports. The
manual `seed:government` command is retained only to provision a real government
account; it does not run during deployment. Existing government users are kept
when deploying against the same Atlas database.

Keep Vercel authentication protection off on public production frontend/API
URLs; the application enforces user and role authentication. AI requests require
the separate service key and must be callable by the backend. Preview deployments
should use separate data and credentials before they are used for testing.


## Map and location-search attribution

Map tiles use OpenStreetMap and retain their visible map-corner credit.
Location suggestions use Geoapify's autocomplete API; searches are sent to
Geoapify. Provider and data-source links are shown with search results and the
selected address rather than as permanent helper text below the empty input.
The README supplements these credits; it does not replace the attribution
required in the interface. See [Geoapify's geocoding attribution](https://www.geoapify.com/geocoding-api/)
and [OpenStreetMap's attribution guidance](https://osmfoundation.org/wiki/Licence/Attribution_Guidelines).
