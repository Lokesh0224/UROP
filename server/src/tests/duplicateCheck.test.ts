/**
 * duplicateCheck.test.ts
 *
 * Tests for POST /api/issues/check-duplicates and the min-description guard
 * in createIssue. Uses vitest + mongodb-memory-server. All AI calls go through
 * an injected fake fetch — the real Python service is never called.
 *
 * The test calls the controller functions directly (not via HTTP) to avoid
 * needing a running Express server, except for the supertest section which
 * tests HTTP-level behaviour (auth, routing).
 */

import {
  afterAll,
  afterEach,
  beforeAll,
  describe,
  expect,
  it,
  vi,
} from 'vitest';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { Issue } from '../models/Issue.js';
import { User } from '../models/User.js';
import { createCheckDuplicatesHandler, createIssue, upvoteIssue, YEARLY_QUOTA_LIMIT } from '../controllers/issue.controller.js';
import { createAiClient, AiClientError } from '../services/aiClient.js';
import express from 'express';
import { protect } from '../middleware/auth.js';
import jwt from 'jsonwebtoken';
import issueRoutes from '../routes/issue.routes.js';
import { validateAiTimeoutMs } from '../services/aiClient.js';

// ─── Shared test setup ────────────────────────────────────────────────────────

let mongoServer: MongoMemoryServer;

const CENTER = { latitude: 16.3007, longitude: 80.4639 };
const JWT_SECRET = process.env['JWT_SECRET'] ?? 'civic_sense_secret_key_2026';

/** Move a point `metres` north of CENTER. */
function north(metres: number): { latitude: number; longitude: number } {
  const lat = CENTER.latitude + (metres / 6_371_000) * (180 / Math.PI);
  return { latitude: lat, longitude: CENTER.longitude };
}

/** Build a minimal Issue document payload. */
function issuePayload(
  description: string,
  opts: {
    lat?: number;
    lon?: number;
    latitude?: number;
    longitude?: number;
    category?: string;
    label?: string;
    userId?: mongoose.Types.ObjectId;
  } = {},
) {
  const lat = opts.latitude ?? opts.lat ?? CENTER.latitude;
  const lon = opts.longitude ?? opts.lon ?? CENTER.longitude;
  return {
    userId: opts.userId ?? new mongoose.Types.ObjectId(),
    category: opts.category ?? 'Infrastructure',
    label: opts.label ?? 'Pothole',
    description,
    severity: 'Medium' as const,
    location: {
      type: 'Point',
      coordinates: [lon, lat], // will be overwritten by pre-validate hook
      latitude: lat,
      longitude: lon,
      country: 'India',
      state: 'Andhra Pradesh',
      district: 'NTR',
      city: 'Vijayawada',
      locality: 'Test locality',
    },
  };
}

/** Build a fake req for the controller (no HTTP). */
function makeReq(
  body: Record<string, unknown>,
  userId: mongoose.Types.ObjectId,
): Record<string, unknown> {
  return { user: { _id: userId }, body } as never;
}

/** Build a fake res that captures status + json. */
function makeRes() {
  const res = {
    _status: 0,
    _body: {} as unknown,
    status(code: number) {
      res._status = code;
      return res;
    },
    json(body: unknown) {
      res._body = body;
      return res;
    },
  };
  return res;
}

/** Make a fake fetch that always returns 200 with the given results. */
function fakeFetch(
  results: { id: string; index: number; score: number }[],
): typeof fetch {
  return vi.fn().mockResolvedValue({
    ok: true,
    status: 200,
    json: async () => ({ results }),
  }) as unknown as typeof fetch;
}

/** Make a fake fetch that throws a network error (unreachable). */
function unreachableFetch(): typeof fetch {
  return vi.fn().mockRejectedValue(new TypeError('fetch failed')) as unknown as typeof fetch;
}

/** Make a fake fetch that aborts (timeout). */
function timeoutFetch(): typeof fetch {
  return vi.fn().mockImplementation((_url: string, opts: RequestInit) => {
    return new Promise<Response>((_resolve, reject) => {
      // Simulate abort signal being triggered.
      const signal = opts?.signal as AbortSignal | undefined;
      if (signal) {
        signal.addEventListener('abort', () => {
          const err = new Error('The operation was aborted');
          (err as any).name = 'AbortError';
          reject(err);
        });
      }
      // Never resolve — wait for the abort.
    });
  }) as unknown as typeof fetch;
}

/** Make a fake fetch that returns a non-200 status. */
function httpErrorFetch(status: number): typeof fetch {
  return vi.fn().mockResolvedValue({
    ok: false,
    status,
    json: async () => ({ error: { code: 'INTERNAL', message: 'fail' } }),
  }) as unknown as typeof fetch;
}

/** Make a fake fetch that returns non-JSON. */
function nonJsonFetch(): typeof fetch {
  return vi.fn().mockResolvedValue({
    ok: true,
    status: 200,
    json: async () => { throw new SyntaxError('Unexpected token'); },
  }) as unknown as typeof fetch;
}

// ─── Setup / teardown ─────────────────────────────────────────────────────────

beforeAll(async () => {
  mongoServer = await MongoMemoryServer.create();
  await mongoose.connect(mongoServer.getUri());
  await Issue.init(); // ensure 2dsphere index is built
});

afterEach(async () => {
  await Issue.deleteMany({});
  await User.deleteMany({});
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongoServer?.stop();
});

// ─── Helpers ──────────────────────────────────────────────────────────────────

/** Create a user in the DB and return its ObjectId. */
async function createUser(): Promise<mongoose.Types.ObjectId> {
  const user = await User.create({
    name: 'Test User',
    email: `test-${Date.now()}-${Math.random()}@example.com`,
    postsCountYear: 0,
    upvotesCountYear: 0,
    lastResetYear: new Date().getFullYear(),
  });
  return user._id;
}

/** Helper: create an issue in the DB and return its string id. */
async function seedIssue(
  description: string,
  opts: {
    lat?: number;
    lon?: number;
    latitude?: number;
    longitude?: number;
    category?: string;
    label?: string;
    userId?: mongoose.Types.ObjectId;
    upvotedBy?: mongoose.Types.ObjectId[];
  } = {},
): Promise<string> {
  const created = await Issue.create({
    ...issuePayload(description, opts),
    upvotedBy: opts.upvotedBy ?? [],
    upvotes: (opts.upvotedBy ?? []).length,
  });
  return String(created._id);
}

/** Run checkDuplicates with a given fakeF fetch and return { status, body }. */
async function runCheck(
  body: Record<string, unknown>,
  userId: mongoose.Types.ObjectId,
  fakeF: typeof fetch,
) {
  const client = createAiClient({ fetchImpl: fakeF, baseUrl: 'http://fake', timeoutMs: 1000 });
  const req = makeReq(body, userId);
  const res = makeRes();
  await createCheckDuplicatesHandler(client)(req as never, res as never, (() => undefined) as never);
  return { status: res._status, body: res._body as Record<string, unknown> };
}

async function runUpvote(issueId: string, userId?: mongoose.Types.ObjectId) {
  const req = {
    params: { id: issueId },
    ...(userId ? { user: { _id: userId } } : {}),
  };
  const res = makeRes();
  await upvoteIssue(req as never, res as never);
  return { status: res._status, body: res._body as Record<string, any> };
}

const validCheckBody = (lat = CENTER.latitude, lon = CENTER.longitude) => ({
  category: 'Infrastructure',
  label: 'Pothole',
  description: 'There is a very large pothole on the main road near the signal',
  location: { latitude: lat, longitude: lon },
});

// ─── 1. No candidates ─────────────────────────────────────────────────────────

describe('no candidates', () => {
  it('returns tier:none, aiStatus:not_needed and never calls the AI client', async () => {
    const userId = await createUser();
    const spy = vi.fn();
    // fetchImpl should never be called
    const client = createAiClient({ fetchImpl: spy as unknown as typeof fetch, baseUrl: 'http://fake', timeoutMs: 100 });
    const req = makeReq(validCheckBody(), userId);
    const res = makeRes();
    await createCheckDuplicatesHandler(client)(req as never, res as never, (() => undefined) as never);
    expect(res._status).toBe(200);
    const b = res._body as Record<string, unknown>;
    expect(b['tier']).toBe('none');
    expect(b['aiStatus']).toBe('not_needed');
    expect(b['candidateCount']).toBe(0);
    expect(b['bestScore']).toBeNull();
    expect(b['matches']).toEqual([]);
    expect(spy).not.toHaveBeenCalled();
  });
});

// ─── 2. Candidate filtering ───────────────────────────────────────────────────

describe('candidate filtering', () => {
  it('includes only same category AND label within radius', async () => {
    const userId = await createUser();
    const inside = north(50);  // 50 m north → inside 100 m radius
    const outside = north(150); // 150 m → outside

    await seedIssue('Same cat label inside radius', { ...inside });
    await seedIssue('Different label inside radius', { ...inside, label: 'Crack' });
    await seedIssue('Different category inside radius', { ...inside, category: 'Sanitation' });
    await seedIssue('Same cat label outside radius', { ...outside });

    const aiSpy = vi.fn();
    // The aiSpy will be called with the candidates; we return a matching result
    const fakeF: typeof fetch = vi.fn().mockImplementation(async (_url: string, init: RequestInit) => {
      const sent = JSON.parse(init.body as string);
      aiSpy(sent);
      // Return score for each candidate sent
      const results = sent.candidates.map((c: { id: string }, i: number) => ({
        id: c.id,
        index: i,
        score: 0.5,
      }));
      return { ok: true, status: 200, json: async () => ({ results }) } as Response;
    }) as unknown as typeof fetch;

    const { status, body } = await runCheck(validCheckBody(), userId, fakeF);
    expect(status).toBe(200);
    expect(body['candidateCount']).toBe(1); // only the inside, same cat+label issue
    // The AI was called with exactly 1 candidate (descriptions only)
    expect(aiSpy).toHaveBeenCalledTimes(1);
    const aiBody = aiSpy.mock.calls[0][0];
    expect(aiBody.candidates).toHaveLength(1);
    expect(aiBody.candidates[0]).toHaveProperty('description');
    expect(aiBody.candidates[0]).not.toHaveProperty('category');
    expect(aiBody.candidates[0]).not.toHaveProperty('label');
    expect(aiBody.candidates[0]).not.toHaveProperty('latitude');
  });

  it('excludes candidate at same coordinates with a different label', async () => {
    const userId = await createUser();
    await seedIssue('Diff label same coords', { label: 'Crack' });
    const { body } = await runCheck(validCheckBody(), userId, fakeFetch([]));
    expect(body['candidateCount']).toBe(0);
    expect(body['aiStatus']).toBe('not_needed');
  });

  it('excludes candidate beyond 100 m', async () => {
    const userId = await createUser();
    await seedIssue('Outside radius', { ...north(150) });
    const { body } = await runCheck(validCheckBody(), userId, fakeFetch([]));
    expect(body['candidateCount']).toBe(0);
  });

  it('excludes candidate with different category', async () => {
    const userId = await createUser();
    await seedIssue('Different category', { category: 'Sanitation' });
    const { body } = await runCheck(validCheckBody(), userId, fakeFetch([]));
    expect(body['candidateCount']).toBe(0);
  });
});

// ─── 3. Tier classification ───────────────────────────────────────────────────

describe('tier classification', () => {
  it('classifies score > 0.80 as high', async () => {
    const userId = await createUser();
    const id = await seedIssue('High similarity description matching pothole issue on road');
    const { body } = await runCheck(
      validCheckBody(),
      userId,
      fakeFetch([{ id, index: 0, score: 0.85 }]),
    );
    expect(body['tier']).toBe('high');
  });

  it('classifies score > 0.65 and <= 0.80 as medium', async () => {
    const userId = await createUser();
    const id = await seedIssue('Medium similarity description pothole road damaged');
    const { body } = await runCheck(
      validCheckBody(),
      userId,
      fakeFetch([{ id, index: 0, score: 0.72 }]),
    );
    expect(body['tier']).toBe('medium');
  });

  it('classifies score <= 0.65 as low', async () => {
    const userId = await createUser();
    const id = await seedIssue('Low similarity description something unrelated road');
    const { body } = await runCheck(
      validCheckBody(),
      userId,
      fakeFetch([{ id, index: 0, score: 0.50 }]),
    );
    expect(body['tier']).toBe('low');
  });

  it('a score exactly equal to DUP_HIGH_THRESHOLD (0.80) is NOT high — it is medium', async () => {
    const userId = await createUser();
    const id = await seedIssue('At high threshold exactly equal to boundary score road');
    const { body } = await runCheck(
      validCheckBody(),
      userId,
      fakeFetch([{ id, index: 0, score: 0.80 }]),
    );
    // score 0.80 is NOT > 0.80, so it must be medium (0.80 > 0.65)
    expect(body['tier']).toBe('medium');
  });

  it('a score exactly equal to DUP_MEDIUM_THRESHOLD (0.65) is NOT medium — it is low', async () => {
    const userId = await createUser();
    const id = await seedIssue('At medium threshold exactly boundary comparison road issue');
    const { body } = await runCheck(
      validCheckBody(),
      userId,
      fakeFetch([{ id, index: 0, score: 0.65 }]),
    );
    // score 0.65 is NOT > 0.65, so it must be low
    expect(body['tier']).toBe('low');
  });

  it.each([
    [0.8004, 'high'],
    [0.6504, 'medium'],
    [0.8, 'medium'],
    [0.65, 'low'],
  ] as const)('keeps overall and match tier consistent for raw score %s', async (score, tier) => {
    const userId = await createUser();
    const id = await seedIssue('Near threshold tier consistency test issue');
    const { body } = await runCheck(validCheckBody(), userId, fakeFetch([{ id, index: 0, score }]));
    expect(body['tier']).toBe(tier);
    const matches = body['matches'] as Array<Record<string, unknown>>;
    if (tier === 'low') expect(matches).toHaveLength(0);
    else expect(matches[0]?.['tier']).toBe(tier);
  });

  it('overall tier uses the best candidate score', async () => {
    const userId = await createUser();
    const id1 = await seedIssue('Low scoring candidate for overall tier test on road');
    const inside = north(30);
    const id2 = await seedIssue('High scoring candidate for overall tier test on pothole', { ...inside });
    const { body } = await runCheck(
      validCheckBody(),
      userId,
      fakeFetch([
        { id: id1, index: 0, score: 0.50 }, // low
        { id: id2, index: 1, score: 0.90 }, // high
      ]),
    );
    expect(body['tier']).toBe('high');
  });
});

// ─── 4. Matches shape ─────────────────────────────────────────────────────────

describe('matches content', () => {
  it('contains only medium/high candidates, sorted by score desc, max 5', async () => {
    const userId = await createUser();
    const positions = [0, 10, 20, 30, 40, 50].map((m) => north(m));
    const ids = await Promise.all(
      positions.map((p, i) => seedIssue(`Issue ${i} for matches test road pothole civic`, { ...p })),
    );
    const scores = [0.90, 0.85, 0.70, 0.60, 0.82, 0.75];
    const results = ids.map((id, i) => ({ id, index: i, score: scores[i]! }));

    const { body } = await runCheck(
      validCheckBody(),
      userId,
      fakeFetch(results),
    );
    const matches = body['matches'] as Record<string, unknown>[];
    // Only medium (>0.65) and high (>0.80): all scores here — 0.90, 0.85, 0.70, 0.82, 0.75 qualify
    // 0.60 is low so excluded
    const presentScores = matches.map((m) => m['similarityScore']);
    expect(presentScores).not.toContain(0.60);
    // Sorted descending
    for (let i = 0; i < presentScores.length - 1; i++) {
      expect(presentScores[i]! >= presentScores[i + 1]!).toBe(true);
    }
    // Max 5
    expect(matches.length).toBeLessThanOrEqual(5);
    // Each match has required fields
    const match = matches[0]!;
    expect(match).toHaveProperty('id');
    expect(match).toHaveProperty('description');
    expect(match).toHaveProperty('category');
    expect(match).toHaveProperty('label');
    expect(match).toHaveProperty('locality');
    expect(match).toHaveProperty('photoUrl');
    expect(match).toHaveProperty('upvotes');
    expect(match).toHaveProperty('hasUpvoted');
    expect(match).toHaveProperty('isOwn');
    expect(match).toHaveProperty('distanceMeters');
    expect(match).toHaveProperty('similarityScore');
    expect(match).toHaveProperty('tier');
    expect(match).toHaveProperty('createdAt');
  });

  it('hasUpvoted is true when the requesting user has upvoted', async () => {
    const userId = await createUser();
    const id = await seedIssue('Upvoted issue test for hasUpvoted field road pothole', {
      upvotedBy: [userId],
    });
    const { body } = await runCheck(
      validCheckBody(),
      userId,
      fakeFetch([{ id, index: 0, score: 0.90 }]),
    );
    const matches = body['matches'] as Record<string, unknown>[];
    expect(matches[0]!['hasUpvoted']).toBe(true);
  });

  it('hasUpvoted is false when the requesting user has not upvoted', async () => {
    const userId = await createUser();
    const otherUser = await createUser();
    const id = await seedIssue('Not upvoted issue test for hasUpvoted road pothole', {
      upvotedBy: [otherUser],
    });
    const { body } = await runCheck(
      validCheckBody(),
      userId,
      fakeFetch([{ id, index: 0, score: 0.90 }]),
    );
    const matches = body['matches'] as Record<string, unknown>[];
    expect(matches[0]!['hasUpvoted']).toBe(false);
  });

  it('isOwn is true when the requesting user owns the issue', async () => {
    const userId = await createUser();
    const id = await seedIssue('Own issue test for isOwn field road pothole large', { userId });
    const { body } = await runCheck(
      validCheckBody(),
      userId,
      fakeFetch([{ id, index: 0, score: 0.90 }]),
    );
    const matches = body['matches'] as Record<string, unknown>[];
    expect(matches[0]!['isOwn']).toBe(true);
  });

  it('isOwn is false when the requesting user does not own the issue', async () => {
    const userId = await createUser();
    const otherId = await createUser();
    const id = await seedIssue('Not own issue test for isOwn field road pothole', { userId: otherId });
    const { body } = await runCheck(
      validCheckBody(),
      userId,
      fakeFetch([{ id, index: 0, score: 0.90 }]),
    );
    const matches = body['matches'] as Record<string, unknown>[];
    expect(matches[0]!['isOwn']).toBe(false);
  });

  it('upvotedBy array is never present in matches', async () => {
    const userId = await createUser();
    const id = await seedIssue('No upvotedBy in response check for road pothole issue', {
      upvotedBy: [userId],
    });
    const { body } = await runCheck(
      validCheckBody(),
      userId,
      fakeFetch([{ id, index: 0, score: 0.90 }]),
    );
    const matches = body['matches'] as Record<string, unknown>[];
    expect(matches[0]).not.toHaveProperty('upvotedBy');
  });

  it('distanceMeters is plausible (≤ DUPLICATE_RADIUS_METERS)', async () => {
    const userId = await createUser();
    const pos = north(60); // 60 m away
    const id = await seedIssue('Distance check issue road pothole sixty metres away test', { ...pos });
    const { body } = await runCheck(
      validCheckBody(),
      userId,
      fakeFetch([{ id, index: 0, score: 0.90 }]),
    );
    const matches = body['matches'] as Record<string, unknown>[];
    const dm = matches[0]!['distanceMeters'] as number;
    expect(dm).toBeGreaterThanOrEqual(0);
    expect(dm).toBeLessThanOrEqual(100); // within radius
    expect(Number.isInteger(dm)).toBe(true);
  });

  it('similarityScore is rounded to 3 decimal places', async () => {
    const userId = await createUser();
    const id = await seedIssue('Score rounding test issue road pothole civic sense large test');
    const { body } = await runCheck(
      validCheckBody(),
      userId,
      fakeFetch([{ id, index: 0, score: 0.856789 }]),
    );
    const matches = body['matches'] as Record<string, unknown>[];
    expect(matches[0]!['similarityScore']).toBe(0.857);
  });
});

// ─── 5. AI failure handling ───────────────────────────────────────────────────

describe('AI failure handling', () => {
  async function seedAndRunWith(fetchImpl: typeof fetch) {
    const userId = await createUser();
    await seedIssue('AI failure test issue road pothole civic sense');
    return runCheck(validCheckBody(), userId, fetchImpl);
  }

  function assertUnavailable(body: Record<string, unknown>) {
    expect(body['tier']).toBe('none');
    expect(body['aiStatus']).toBe('unavailable');
    expect(body['bestScore']).toBeNull();
    expect(body['matches']).toEqual([]);
    // Must never be medium/high
    expect(body['tier']).not.toBe('medium');
    expect(body['tier']).not.toBe('high');
  }

  it('timeout → 200 + unavailable + none', async () => {
    const { status, body } = await seedAndRunWith(timeoutFetch());
    expect(status).toBe(200);
    assertUnavailable(body);
  });

  it('unreachable (network error) → 200 + unavailable + none', async () => {
    const { status, body } = await seedAndRunWith(unreachableFetch());
    expect(status).toBe(200);
    assertUnavailable(body);
  });

  it('HTTP 500 from AI → 200 + unavailable + none', async () => {
    const { status, body } = await seedAndRunWith(httpErrorFetch(500));
    expect(status).toBe(200);
    assertUnavailable(body);
  });

  it('HTTP 422 from AI → 200 + unavailable + none', async () => {
    const { status, body } = await seedAndRunWith(httpErrorFetch(422));
    expect(status).toBe(200);
    assertUnavailable(body);
  });

  it('non-JSON response → 200 + unavailable + none', async () => {
    const { status, body } = await seedAndRunWith(nonJsonFetch());
    expect(status).toBe(200);
    assertUnavailable(body);
  });

  it('unknown id in results → 200 + unavailable + none', async () => {
    const userId = await createUser();
    const id = await seedIssue('Unknown id test issue road pothole civic sense description');
    const unknownId = new mongoose.Types.ObjectId().toString();
    const { status, body } = await runCheck(
      validCheckBody(),
      userId,
      fakeFetch([{ id: unknownId, index: 0, score: 0.9 }]),
    );
    expect(status).toBe(200);
    assertUnavailable(body);
  });

  it('duplicate id in results → 200 + unavailable + none', async () => {
    const userId = await createUser();
    const id = await seedIssue('Duplicate id test issue road pothole civic sense description');
    const { status, body } = await runCheck(
      validCheckBody(),
      userId,
      fakeFetch([
        { id, index: 0, score: 0.9 },
        { id, index: 1, score: 0.5 }, // same id twice
      ]),
    );
    expect(status).toBe(200);
    assertUnavailable(body);
  });

  it('NaN score in results → 200 + unavailable + none', async () => {
    const userId = await createUser();
    const id = await seedIssue('NaN score test issue road pothole civic description large');
    const fakeF: typeof fetch = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({ results: [{ id, index: 0, score: NaN }] }),
    }) as unknown as typeof fetch;
    const { status, body } = await runCheck(validCheckBody(), userId, fakeF);
    expect(status).toBe(200);
    assertUnavailable(body);
  });

  it('out-of-range score (> 1) in results → 200 + unavailable + none', async () => {
    const userId = await createUser();
    const id = await seedIssue('Out of range score test issue road pothole civic description');
    const { status, body } = await runCheck(
      validCheckBody(),
      userId,
      fakeFetch([{ id, index: 0, score: 1.5 }]),
    );
    expect(status).toBe(200);
    assertUnavailable(body);
  });

  it('wrong number of results (fewer than candidates) → 200 + unavailable + none', async () => {
    const userId = await createUser();
    const id1 = await seedIssue('Candidate one for wrong count test road pothole civic');
    const pos2 = north(30);
    const id2 = await seedIssue('Candidate two for wrong count test road pothole civic', { ...pos2 });
    // Return only 1 result for 2 candidates
    const { status, body } = await runCheck(
      validCheckBody(),
      userId,
      fakeFetch([{ id: id1, index: 0, score: 0.9 }]),
    );
    expect(status).toBe(200);
    assertUnavailable(body);
  });

  it('AI call carries only descriptions (no category, label, or location)', async () => {
    const userId = await createUser();
    const id = await seedIssue('Description only check issue road pothole civic sense test');
    let capturedBody: unknown;
    const fakeF: typeof fetch = vi.fn().mockImplementation(async (_url: string, init: RequestInit) => {
      capturedBody = JSON.parse(init.body as string);
      return {
        ok: true,
        status: 200,
        json: async () => ({ results: [{ id, index: 0, score: 0.5 }] }),
      } as Response;
    }) as unknown as typeof fetch;

    await runCheck(validCheckBody(), userId, fakeF);
    const sent = capturedBody as { description: string; candidates: Record<string, unknown>[] };
    expect(sent).toHaveProperty('description');
    expect(sent).toHaveProperty('candidates');
    // Each candidate must only have id and description
    for (const c of sent.candidates) {
      expect(Object.keys(c).sort()).toEqual(['description', 'id'].sort());
    }
  });
});

// ─── 6. Validation 400s ───────────────────────────────────────────────────────

describe('validation 400s', () => {
  async function runValidation(body: Record<string, unknown>) {
    const userId = await createUser();
    const client = createAiClient({ fetchImpl: unreachableFetch(), baseUrl: 'http://fake', timeoutMs: 100 });
    const req = makeReq(body, userId);
    const res = makeRes();
    await createCheckDuplicatesHandler(client)(req as never, res as never, (() => undefined) as never);
    return { status: res._status, body: res._body as Record<string, unknown> };
  }

  it('missing category → 400', async () => {
    const { status } = await runValidation({ label: 'Pothole', description: 'Valid description that is at least twenty five characters long', location: { latitude: 16.3, longitude: 80.4 } });
    expect(status).toBe(400);
  });

  it('empty category → 400', async () => {
    const { status } = await runValidation({ category: '   ', label: 'Pothole', description: 'Valid description that is at least twenty five characters long', location: { latitude: 16.3, longitude: 80.4 } });
    expect(status).toBe(400);
  });

  it('missing label → 400', async () => {
    const { status } = await runValidation({ category: 'Infrastructure', description: 'Valid description that is at least twenty five characters long', location: { latitude: 16.3, longitude: 80.4 } });
    expect(status).toBe(400);
  });

  it('empty label → 400', async () => {
    const { status } = await runValidation({ category: 'Infrastructure', label: '', description: 'Valid description that is at least twenty five characters long', location: { latitude: 16.3, longitude: 80.4 } });
    expect(status).toBe(400);
  });

  it('description too short → 400', async () => {
    const { status } = await runValidation({ category: 'Infrastructure', label: 'Pothole', description: 'short', location: { latitude: 16.3, longitude: 80.4 } });
    expect(status).toBe(400);
  });

  it('latitude out of range (> 90) → 400', async () => {
    const { status } = await runValidation({ ...validCheckBody(), location: { latitude: 91, longitude: 80.4 } });
    expect(status).toBe(400);
  });

  it('latitude out of range (< -90) → 400', async () => {
    const { status } = await runValidation({ ...validCheckBody(), location: { latitude: -91, longitude: 80.4 } });
    expect(status).toBe(400);
  });

  it('longitude out of range (> 180) → 400', async () => {
    const { status } = await runValidation({ ...validCheckBody(), location: { latitude: 16.3, longitude: 181 } });
    expect(status).toBe(400);
  });

  it('longitude out of range (< -180) → 400', async () => {
    const { status } = await runValidation({ ...validCheckBody(), location: { latitude: 16.3, longitude: -181 } });
    expect(status).toBe(400);
  });
});

// ─── 7. Auth: 401 without token ───────────────────────────────────────────────

describe('auth: 401 without token', () => {
  it('returns 401 when req.user is absent', async () => {
    const client = createAiClient({ fetchImpl: unreachableFetch(), baseUrl: 'http://fake', timeoutMs: 100 });
    const req = { user: undefined, body: validCheckBody() };
    const res = makeRes();
    await createCheckDuplicatesHandler(client)(req as never, res as never, (() => undefined) as never);
    expect(res._status).toBe(401);
  });

  it('returns 401 via HTTP when no Bearer token is supplied', async () => {
    const app = express();
    app.use(express.json());
    app.use('/api/issues', issueRoutes);
    const server = app.listen(0, '127.0.0.1');
    try {
      await new Promise<void>((resolve, reject) => {
        server.once('listening', resolve);
        server.once('error', reject);
      });
      const address = server.address();
      if (!address || typeof address === 'string') throw new Error('Test server did not bind a port');
      const response = await fetch(`http://127.0.0.1:${address.port}/api/issues/check-duplicates`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(validCheckBody()),
      });
      expect(response.status).toBe(401);
    } finally {
      if (server.listening) {
        await new Promise<void>((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
      }
    }
  });
});

describe('duplicate check unexpected errors', () => {
  it('returns a generic 500 when the candidate query rejects', async () => {
    const findSpy = vi.spyOn(Issue, 'find').mockReturnValue({
      limit: () => ({ lean: () => Promise.reject(new Error('private database detail')) }),
    } as never);
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    try {
      const userId = await createUser();
      const res = makeRes();
      const client = createAiClient({ fetchImpl: unreachableFetch() });
      await createCheckDuplicatesHandler(client)(makeReq(validCheckBody(), userId) as never, res as never, (() => undefined) as never);
      expect(res._status).toBe(500);
      expect(res._body).toEqual({ message: 'Failed to check for duplicates' });
      expect(errorSpy).toHaveBeenCalledWith(expect.not.stringContaining('private database detail'));
    } finally {
      findSpy.mockRestore();
      errorSpy.mockRestore();
    }
  });
});

describe('AI timeout configuration and response-body timeout', () => {
  it('rejects invalid timeout values', () => {
    expect(() => validateAiTimeoutMs(Number('not-a-number'))).toThrow(/positive integer/);
    expect(() => validateAiTimeoutMs(0)).toThrow(/positive integer/);
  });

  it('times out while reading a stalled response body', async () => {
    const fetchImpl: typeof fetch = vi.fn().mockImplementation(async (_url: string, init: RequestInit) => ({
      ok: true,
      status: 200,
      json: () => new Promise((_resolve, reject) => {
        (init.signal as AbortSignal).addEventListener('abort', () => {
          const error = new Error('aborted');
          error.name = 'AbortError';
          reject(error);
        }, { once: true });
      }),
    } as Response)) as unknown as typeof fetch;
    const client = createAiClient({ baseUrl: 'http://fake', timeoutMs: 20, fetchImpl });
    await expect(client.scoreDuplicates('description', [{ id: 'candidate', description: 'existing' }]))
      .rejects.toMatchObject({ kind: 'timeout' });
  });
});

// ─── 8. Threshold config validation ──────────────────────────────────────────

describe('threshold config validation', () => {
  it('scoreTier: medium >= high would never occur (enforced at startup)', () => {
    // This is a whitebox test: verify scoreTier itself uses strict >
    // We can test indirectly by checking that 0.80 (== DUP_HIGH_THRESHOLD) is medium.
    // We already test this above; here we document the invariant.
    // The real enforcement (medium < high) is in duplicateCheckConfig.ts at module load.
    // We verify the threshold constants are sane.
    const DUP_HIGH     = Number(process.env['DUP_HIGH_THRESHOLD']   ?? 0.80);
    const DUP_MEDIUM   = Number(process.env['DUP_MEDIUM_THRESHOLD'] ?? 0.65);
    expect(DUP_MEDIUM).toBeLessThan(DUP_HIGH);
  });
});

// ─── 9. createIssue min-description guard ─────────────────────────────────────

describe('createIssue min-description guard', () => {
  it('returns 400 with a clear message when description is too short', async () => {
    const userId = await createUser();
    const findUser = vi.spyOn(User, 'findById');
    const res = makeRes();
    await createIssue(
      {
        user: { _id: userId },
        body: {
          category: 'Infrastructure',
          label: 'Pothole',
          description: 'short',
          severity: 'Medium',
          location: {
            latitude: CENTER.latitude,
            longitude: CENTER.longitude,
            country: 'India',
            state: 'AP',
            district: 'NTR',
            city: 'VJA',
            locality: 'Test',
          },
        },
      } as never,
      res as never,
    );
    expect(res._status).toBe(400);
    expect((res._body as Record<string, unknown>)['message']).toMatch(/at least 25/i);
    // Must not reach DB/quota work
    expect(findUser).not.toHaveBeenCalled();
    findUser.mockRestore();
  });

  it('returns 201 for a valid issue (unchanged success path)', async () => {
    const user = await User.create({
      name: 'Creator',
      email: `creator-${Date.now()}@test.com`,
      postsCountYear: 0,
      upvotesCountYear: 0,
      lastResetYear: new Date().getFullYear(),
    });
    const res = makeRes();
    await createIssue(
      {
        user: { _id: user._id },
        body: {
          category: 'Infrastructure',
          label: 'Pothole',
          description: 'There is a very large pothole near the main signal causing traffic problems',
          severity: 'Medium',
          location: {
            latitude: CENTER.latitude,
            longitude: CENTER.longitude,
            country: 'India',
            state: 'Andhra Pradesh',
            district: 'NTR',
            city: 'Vijayawada',
            locality: 'Test locality',
          },
        },
      } as never,
      res as never,
    );
    expect(res._status).toBe(201);
    const body = res._body as Record<string, unknown>;
    expect(body).toHaveProperty('issue');
    expect(body).toHaveProperty('userQuota');
  });
});

// ─── Atomic upvote quota and issue mutation ───────────────────────────────────

describe('atomic upvote route behavior', () => {
  it('preserves the successful response shape, populates the issue, and allows self-upvotes', async () => {
    const ownerAndVoter = await createUser();
    await User.updateOne({ _id: ownerAndVoter }, { $set: { postsCountYear: 2 } });
    const issueId = await seedIssue('Self-upvoted issue remains allowed', { userId: ownerAndVoter });

    const { status, body } = await runUpvote(issueId, ownerAndVoter);

    expect(status).toBe(200);
    expect(Object.keys(body).sort()).toEqual(['issue', 'message', 'userQuota']);
    expect(body.message).toBe('Upvoted successfully');
    expect(body.issue.upvotes).toBe(1);
    expect(body.issue.upvotedBy).toHaveLength(1);
    expect(body.issue.userId).toMatchObject({ name: 'Test User', avatar: expect.any(String) });
    expect(body.issue.userId).not.toHaveProperty('email');
    expect(body.userQuota).toEqual({
      postsCountYear: 2,
      upvotesCountYear: 1,
      postsLeft: 8,
      upvotesLeft: YEARLY_QUOTA_LIMIT - 1,
    });
  });

  it('returns 404 for a missing issue without consuming quota', async () => {
    const userId = await createUser();
    const missingId = new mongoose.Types.ObjectId().toString();

    const { status, body } = await runUpvote(missingId, userId);

    expect(status).toBe(404);
    expect(body).toEqual({ message: 'Issue not found' });
    expect((await User.findById(userId))?.upvotesCountYear).toBe(0);
  });

  it('returns 400 for an already-upvoted issue and refunds the reservation', async () => {
    const userId = await createUser();
    const issueId = await seedIssue('Already supported issue', { upvotedBy: [userId] });

    const { status, body } = await runUpvote(issueId, userId);

    expect(status).toBe(400);
    expect(body).toEqual({ message: 'You have already upvoted this issue' });
    expect((await User.findById(userId))?.upvotesCountYear).toBe(0);
  });

  it('returns 403 when quota is exhausted before checking an already-upvoted issue', async () => {
    const userId = await createUser();
    await User.updateOne({ _id: userId }, { $set: { upvotesCountYear: YEARLY_QUOTA_LIMIT } });
    const issueId = await seedIssue('Already supported issue at quota', { upvotedBy: [userId] });

    const { status, body } = await runUpvote(issueId, userId);

    expect(status).toBe(403);
    expect(body).toEqual({
      message: `Quota Exceeded: You have reached your maximum limit of ${YEARLY_QUOTA_LIMIT} upvotes for this calendar year.`,
      quotaType: 'UPVOTES',
      upvotesLeft: 0,
    });
  });

  it('preserves 401, 404 user, and invalid-id 500 behavior', async () => {
    const issueId = await seedIssue('Status behavior issue');
    const unauthorized = await runUpvote(issueId);
    expect(unauthorized.status).toBe(401);
    expect(unauthorized.body).toEqual({ message: 'Authentication required' });

    const unknownUser = new mongoose.Types.ObjectId();
    const missingUser = await runUpvote(issueId, unknownUser);
    expect(missingUser.status).toBe(404);
    expect(missingUser.body).toEqual({ message: 'User not found' });

    const userId = await createUser();
    const invalidId = await runUpvote('not-an-object-id', userId);
    expect(invalidId.status).toBe(500);
    expect(invalidId.body.message).toBe('Failed to upvote issue');
  });

  it('resets the annual quota before applying the upvote limit', async () => {
    const userId = await createUser();
    await User.updateOne({ _id: userId }, {
      $set: { upvotesCountYear: YEARLY_QUOTA_LIMIT, lastResetYear: new Date().getFullYear() - 1 },
    });
    const issueId = await seedIssue('Issue after annual reset');

    const { status } = await runUpvote(issueId, userId);

    expect(status).toBe(200);
    const user = await User.findById(userId);
    expect(user?.lastResetYear).toBe(new Date().getFullYear());
    expect(user?.upvotesCountYear).toBe(1);
  });

  it('allows exactly one of ten concurrent upvotes on the same issue and refunds the rest', async () => {
    const userId = await createUser();
    const issueId = await seedIssue('Concurrent same issue', { userId });

    const results = await Promise.all(Array.from({ length: 10 }, () => runUpvote(issueId, userId)));

    expect(results.filter((result) => result.status === 200)).toHaveLength(1);
    expect(results.filter((result) => result.status === 400)).toHaveLength(9);
    const issue = await Issue.findById(issueId);
    expect(issue?.upvotes).toBe(1);
    expect(issue?.upvotedBy).toHaveLength(1);
    expect((await User.findById(userId))?.upvotesCountYear).toBe(1);
  });

  it('reserves no more than the yearly limit across concurrent issues', async () => {
    const userId = await createUser();
    const issueIds = await Promise.all(Array.from({ length: YEARLY_QUOTA_LIMIT + 3 }, (_, index) =>
      seedIssue(`Concurrent issue ${index}`)
    ));

    const results = await Promise.all(issueIds.map((issueId) => runUpvote(issueId, userId)));

    expect(results.filter((result) => result.status === 200)).toHaveLength(YEARLY_QUOTA_LIMIT);
    expect(results.filter((result) => result.status === 403)).toHaveLength(3);
    expect((await User.findById(userId))?.upvotesCountYear).toBe(YEARLY_QUOTA_LIMIT);
    const issues = await Issue.find({ _id: { $in: issueIds } });
    expect(issues.reduce((sum, issue) => sum + issue.upvotes, 0)).toBe(YEARLY_QUOTA_LIMIT);
  });

  it('refunds the reserved quota when the atomic issue update throws', async () => {
    const userId = await createUser();
    const issueId = await seedIssue('Issue update failure', { userId });
    const updateSpy = vi.spyOn(Issue, 'findOneAndUpdate').mockRejectedValueOnce(new Error('database failure'));

    try {
      const { status, body } = await runUpvote(issueId, userId);
      expect(status).toBe(500);
      expect(body.message).toBe('Failed to upvote issue');
      expect((await User.findById(userId))?.upvotesCountYear).toBe(0);
      expect((await Issue.findById(issueId))?.upvotes).toBe(0);
    } finally {
      updateSpy.mockRestore();
    }
  });
});

describe('status-aware duplicates and upvotes', () => {
  it.each(['Resolved', 'Closed'])('excludes %s candidates', async status => {
    const userId = await createUser();
    const id = await seedIssue('Existing road damage near the main bus stop');
    await Issue.updateOne({ _id: id }, { $set: { status } });
    const scoreDuplicates = vi.fn();
    const res = { status: vi.fn().mockReturnThis(), json: vi.fn() };
    await createCheckDuplicatesHandler({ scoreDuplicates })({ user: { _id: userId }, body: validCheckBody() } as never, res as never, vi.fn());
    expect(res.status).toHaveBeenCalledWith(200);
    expect(res.json).toHaveBeenCalledWith(expect.objectContaining({ candidateCount: 0 }));
    expect(scoreDuplicates).not.toHaveBeenCalled();
  });
  it('includes a candidate with no stored status', async () => {
    const userId = await createUser();
    const id = await seedIssue('Existing road damage near the main bus stop');
    await Issue.updateOne({ _id: id }, { $unset: { status: 1 } });
    const { body } = await runCheck(validCheckBody(), userId, fakeFetch([{ id, index: 0, score: 0.9 }]));
    expect(body['candidateCount']).toBe(1);
    expect(body['tier']).toBe('high');
  });
  it.each(['Resolved', 'Closed'])('returns 409 for %s and refunds quota', async status => {
    const userId = await createUser();
    const id = await seedIssue('Existing road damage near the main bus stop');
    await Issue.updateOne({ _id: id }, { $set: { status } });
    const before = await User.findById(userId);
    const issueBefore = await Issue.findById(id);
    const res = { status: vi.fn().mockReturnThis(), json: vi.fn() };
    await upvoteIssue({ user: before, params: { id } } as never, res as never);
    expect(res.status).toHaveBeenCalledWith(409);
    expect(res.json).toHaveBeenCalledWith({ message: 'Resolved or closed issues cannot be upvoted.' });
    expect((await User.findById(userId))?.upvotesCountYear).toBe(before?.upvotesCountYear);
    expect((await Issue.findById(id))?.upvotes).toBe(issueBefore?.upvotes);
  });
  it.each(['Resolved', 'Closed'])('returns 409 for %s even when annual quota is exhausted', async status => {
    const userId = await createUser();
    const id = await seedIssue('Existing road damage near the main bus stop');
    await User.updateOne({ _id: userId }, { $set: { upvotesCountYear: YEARLY_QUOTA_LIMIT } });
    await Issue.updateOne({ _id: id }, { $set: { status } });
    const res = { status: vi.fn().mockReturnThis(), json: vi.fn() };
    await upvoteIssue({ user: await User.findById(userId), params: { id } } as never, res as never);
    expect(res.status).toHaveBeenCalledWith(409);
    expect((await User.findById(userId))?.upvotesCountYear).toBe(YEARLY_QUOTA_LIMIT);
  });
  it('accepts an upvote on a legacy issue without a stored status', async () => {
    const userId = await createUser();
    const id = await seedIssue('Existing road damage near the main bus stop');
    await Issue.updateOne({ _id: id }, { $unset: { status: 1 } });
    const res = { status: vi.fn().mockReturnThis(), json: vi.fn() };
    await upvoteIssue({ user: await User.findById(userId), params: { id } } as never, res as never);
    expect(res.status).toHaveBeenCalledWith(200);
    expect((await User.findById(userId))?.upvotesCountYear).toBe(1);
  });
});
