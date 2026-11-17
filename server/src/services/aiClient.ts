/**
 * aiClient.ts
 *
 * HTTP client for the Python AI scoring service.
 *
 * Contract:
 *   POST {baseUrl}/duplicates
 *   Body: { description: string; candidates: { id: string; description: string }[] }
 *   Response: { results: { id: string; index: number; score: number }[] }
 *   Sorted by score descending. Scores are cosine similarities in [-1, 1].
 *   Empty candidates → { results: [] }.
 *   Errors: { error: { code, message } } with HTTP 422 / 503 / 500.
 *
 * Security note: remote AI deployments require the shared AI_SERVICE_API_KEY.
 * The browser must NEVER call it directly.
 *
 * AbortController is used for the request timeout because the Fetch API has
 * no separate connect timeout; AbortController cancels the entire request
 * (including connection establishment and waiting for the response body).
 */

// ─── Types ────────────────────────────────────────────────────────────────────

export interface AiCandidate {
  id: string;
  description: string;
}

export interface AiScoreResult {
  id: string;
  index: number;
  score: number;
}

export interface AiScoringResponse {
  results: AiScoreResult[];
}

export type AiErrorKind =
  | 'timeout'
  | 'unreachable'
  | 'http_status'
  | 'bad_response';

export class AiClientError extends Error {
  readonly kind: AiErrorKind;
  readonly statusCode?: number;

  constructor(kind: AiErrorKind, message: string, statusCode?: number) {
    super(message);
    this.name = 'AiClientError';
    this.kind = kind;
    this.statusCode = statusCode;
  }
}

export interface AiClient {
  scoreDuplicates(
    description: string,
    candidates: AiCandidate[],
  ): Promise<AiScoreResult[]>;
}

export interface AiClientOptions {
  baseUrl?: string;
  timeoutMs?: number;
  /** Injectable fetch for testing; defaults to global fetch. */
  fetchImpl?: typeof fetch;
}

export function validateAiTimeoutMs(value: number): number {
  if (!Number.isInteger(value) || value <= 0) {
    throw new Error('AI_REQUEST_TIMEOUT_MS must be a positive integer');
  }
  return value;
}

// ─── Factory ──────────────────────────────────────────────────────────────────

export function createAiClient(opts: AiClientOptions = {}): AiClient {
  const baseUrl  = opts.baseUrl  ?? 'http://127.0.0.1:8000';
  const timeoutMs = validateAiTimeoutMs(opts.timeoutMs ?? 5_000);
  const fetchImpl = opts.fetchImpl ?? fetch;

  async function scoreDuplicates(
    description: string,
    candidates: AiCandidate[],
  ): Promise<AiScoreResult[]> {
    const start = Date.now();
    const url = `${baseUrl}/duplicates`;

    // AbortController implements the timeout. Note: fetch has no separate
    // connect timeout; this controller cancels the full request lifecycle
    // (TCP connect + TLS + send + receive).
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const response = await fetchImpl(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...(process.env.AI_SERVICE_API_KEY ? { Authorization: `Bearer ${process.env.AI_SERVICE_API_KEY}` } : {}) },
        body: JSON.stringify({ description, candidates }),
        signal: controller.signal,
      });
      const durationMs = Date.now() - start;

      if (!response.ok) {
        console.info(JSON.stringify({ event: 'ai_client_error', kind: 'http_status', statusCode: response.status, durationMs }));
        throw new AiClientError('http_status', `AI service returned HTTP ${response.status}`, response.status);
      }

      let body: unknown;
      try {
        body = await response.json();
      } catch (err: unknown) {
        if (controller.signal.aborted || (err instanceof Error && (err.name === 'AbortError' || err.name === 'TimeoutError'))) {
          throw new AiClientError('timeout', 'AI service request timed out');
        }
        console.info(JSON.stringify({ event: 'ai_client_error', kind: 'bad_response', durationMs: Date.now() - start }));
        throw new AiClientError('bad_response', 'AI service returned non-JSON body');
      }

      if (!isValidResponse(body, candidates)) {
        console.info(JSON.stringify({ event: 'ai_client_error', kind: 'bad_response', durationMs: Date.now() - start }));
        throw new AiClientError('bad_response', 'AI service response failed validation');
      }
      return (body as AiScoringResponse).results;
    } catch (err: unknown) {
      if (err instanceof AiClientError) {
        if (err.kind === 'timeout') console.info(JSON.stringify({ event: 'ai_client_error', kind: 'timeout', durationMs: Date.now() - start }));
        throw err;
      }
      const durationMs = Date.now() - start;
      if (controller.signal.aborted || (err instanceof Error && (err.name === 'AbortError' || err.name === 'TimeoutError'))) {
        console.info(JSON.stringify({ event: 'ai_client_error', kind: 'timeout', durationMs }));
        throw new AiClientError('timeout', 'AI service request timed out');
      }
      console.info(JSON.stringify({ event: 'ai_client_error', kind: 'unreachable', durationMs }));
      throw new AiClientError('unreachable', 'AI service is unreachable');
    } finally {
      clearTimeout(timer);
    }
  }

  return { scoreDuplicates };
}

// ─── Response Validation ──────────────────────────────────────────────────────

/**
 * Strict response validation:
 *  - Must be a JSON object with a `results` array.
 *  - Number of results must equal number of candidates.
 *  - Every `id` must be one that was sent.
 *  - No duplicate ids in results.
 *  - Every `score` must be a finite number in [-1, 1].
 */
function isValidResponse(body: unknown, candidates: AiCandidate[]): boolean {
  if (
    typeof body !== 'object' ||
    body === null ||
    !Array.isArray((body as { results?: unknown }).results)
  ) {
    return false;
  }

  const results: unknown[] = (body as { results: unknown[] }).results;
  const sentIds = new Set(candidates.map((c) => c.id));

  if (results.length !== candidates.length) return false;

  const seenIds = new Set<string>();

  for (const item of results) {
    if (typeof item !== 'object' || item === null) return false;

    const { id, score } = item as Record<string, unknown>;

    if (typeof id !== 'string' || !sentIds.has(id)) return false;
    if (seenIds.has(id)) return false;
    seenIds.add(id);

    if (typeof score !== 'number' || !Number.isFinite(score) || score < -1 || score > 1) {
      return false;
    }
  }

  return true;
}

// ─── Default Instance ─────────────────────────────────────────────────────────

/**
 * Default AI client built from environment variables.
 * Import this singleton for production use.
 */
export const defaultAiClient: AiClient = createAiClient({
  baseUrl:   process.env['AI_SERVICE_URL']          ?? 'http://127.0.0.1:8000',
  timeoutMs: validateAiTimeoutMs(Number(process.env['AI_REQUEST_TIMEOUT_MS'] ?? 5_000)),
});
