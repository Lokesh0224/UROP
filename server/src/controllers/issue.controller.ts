import { nextReportReference } from '../services/reportReference.js';
import { reportSearchQuery } from '../services/reportSearch.js';
import { IssueApiError } from '../services/issueQuery.js';
import { RequestHandler, Response } from 'express';
import { Issue, IIssue } from '../models/Issue.js';
import { IssueEvent } from '../models/IssueEvent.js';
import { OPEN_STATUS_FILTER, isTerminalIssue, PUBLIC_REPORTER_FIELDS, publicIssue } from '../services/issueQuery.js';
import { User, IUser } from '../models/User.js';
import { AuthenticatedRequest, checkAnnualQuotaReset } from '../middleware/auth.js';
import { defaultAiClient, AiClientError, AiClient } from '../services/aiClient.js';
import { distanceMeters } from '../utils/haversine.js';
import {
  DUP_HIGH_THRESHOLD,
  DUP_MEDIUM_THRESHOLD,
  DUPLICATE_RADIUS_METERS,
  DUPLICATE_MAX_CANDIDATES,
  MIN_DESCRIPTION_LENGTH,
} from '../config/duplicateCheckConfig.js';

export const YEARLY_QUOTA_LIMIT = 10;

export const createIssue = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ message: 'Authentication required' });
      return;
    }

    const { photoUrl, category, label, description, severity, location } = req.body;

    // Validate required fields (category and label replace the old title)
    if (!category || !label || !description || !severity || !location) {
      res.status(400).json({
        message: 'Missing required fields: category, label, description, severity, and location are all required.',
      });
      return;
    }

    if (typeof category !== 'string' || !category.trim()) {
      res.status(400).json({ message: 'Field "category" must be a non-empty string.' });
      return;
    }

    if (typeof label !== 'string' || !label.trim()) {
      res.status(400).json({ message: 'Field "label" must be a non-empty string.' });
      return;
    }

    const { latitude, longitude, country, state, district, city, locality } = location;

    if (
      latitude === undefined ||
      longitude === undefined ||
      !country ||
      !state ||
      !district ||
      !city ||
      !locality
    ) {
      res.status(400).json({ message: 'Incomplete geolocation data (country, state, district, city, locality required)' });
      return;
    }

    if (
      typeof latitude !== 'number' ||
      !Number.isFinite(latitude) ||
      latitude < -90 ||
      latitude > 90 ||
      typeof longitude !== 'number' ||
      !Number.isFinite(longitude) ||
      longitude < -180 ||
      longitude > 180
    ) {
      res.status(400).json({ message: 'Latitude and longitude must be finite numbers within valid ranges.' });
      return;
    }

    // Keep the minimum-length guard after request validation, but before all database and quota operations.
    if (typeof description !== 'string' || description.trim().length < MIN_DESCRIPTION_LENGTH) {
      res.status(400).json({
        message: `Description must be at least ${MIN_DESCRIPTION_LENGTH} characters long.`,
      });
      return;
    }

    let foundUser = await User.findById(req.user._id);
    if (!foundUser) {
      res.status(404).json({ message: 'User not found' });
      return;
    }

    const user = await checkAnnualQuotaReset(foundUser);
    if (!user) {
      res.status(404).json({ message: 'User not found' });
      return;
    }

    // Backend Validation Guard: Annual post limit = 10
    if (user.postsCountYear >= 10) {
      res.status(403).json({
        message: 'Quota Exceeded: You have reached your maximum limit of 10 issue posts for this calendar year.',
        quotaType: 'POSTS',
        postsLeft: 0,
      });
      return;
    }

    const newIssue = await Issue.create({
      reference: await nextReportReference(),
      userId: user._id,
      photoUrl: photoUrl || '',
      category: String(category).trim(),
      label: String(label).trim(),
      description,
      severity,
      location: {
        latitude,
        longitude,
        country: String(country).trim(),
        state: String(state).trim(),
        district: String(district).trim(),
        city: String(city).trim(),
        locality: String(locality).trim(),
      },
      upvotes: 0,
      upvotedBy: [],
    });

    try {
      await IssueEvent.create({
        issueId: newIssue._id,
        actorId: user._id,
        actorRole: user.role,
        type: 'created',
        toStatus: 'Reported',
      });
    } catch {
      console.error(JSON.stringify({ event: 'issue_created_event_failed', issueId: String(newIssue._id) }));
    }

    // Increment user post quota count
    user.postsCountYear += 1;
    await user.save();

    const populatedIssue = await Issue.findById(newIssue._id).populate('userId', PUBLIC_REPORTER_FIELDS);

    res.status(201).json({
      message: 'Issue posted successfully',
      issue: publicIssue(populatedIssue, req.user?._id),
      userQuota: {
        postsCountYear: user.postsCountYear,
        upvotesCountYear: user.upvotesCountYear,
        postsLeft: Math.max(0, 10 - user.postsCountYear),
        upvotesLeft: Math.max(0, 10 - user.upvotesCountYear),
      },
    });
  } catch (error: any) {
    res.status(500).json({ message: 'Failed to create issue', error: error.message });
  }
};

export const getIssues = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { country, state, district, city, locality, sortBy = 'upvotes' } = req.query;

    const filterQuery: any = { ...reportSearchQuery(req.query.q).filter };

    if (country) filterQuery['location.country'] = country;
    if (state) filterQuery['location.state'] = state;
    if (district) filterQuery['location.district'] = district;
    if (city) filterQuery['location.city'] = city;
    if (locality) filterQuery['location.locality'] = locality;

    let sortOption: any = { upvotes: -1, createdAt: -1 };
    if (sortBy === 'newest') {
      sortOption = { createdAt: -1 };
    }

    const issues = await Issue.find(filterQuery)
      .sort(sortOption)
      .populate('userId', PUBLIC_REPORTER_FIELDS);

    res.status(200).json(issues.map(issue => publicIssue(issue, req.user?._id)));
  } catch (error: any) {
    if (error instanceof IssueApiError) { res.status(error.status).json({ message: error.message }); return; }
    res.status(500).json({ message: 'Failed to fetch issues' });
  }
};

export const getIssueById = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const issue = await Issue.findById(id).populate('userId', PUBLIC_REPORTER_FIELDS);
    if (!issue) {
      res.status(404).json({ message: 'Issue not found' });
      return;
    }
    res.status(200).json(publicIssue(issue, req.user?._id));
  } catch (error: any) {
    res.status(500).json({ message: 'Failed to fetch issue', error: error.message });
  }
};

export const upvoteIssue = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ message: 'Authentication required' });
      return;
    }

    const { id } = req.params;
    if (await Issue.exists({ _id: id, isSample: true })) {
      res.status(400).json({ message: 'Sample reports are read-only. Support a resident report instead.' });
      return;
    }

    let foundUser = await User.findById(req.user._id);
    if (!foundUser) {
      res.status(404).json({ message: 'User not found' });
      return;
    }

    const user = await checkAnnualQuotaReset(foundUser);
    if (!user) {
      res.status(404).json({ message: 'User not found' });
      return;
    }

    // Reserve one yearly upvote atomically before changing the issue.
    const reservedUser = await User.findOneAndUpdate(
      { _id: user._id, upvotesCountYear: { $lt: YEARLY_QUOTA_LIMIT } },
      { $inc: { upvotesCountYear: 1 } },
      { new: true },
    );
    if (!reservedUser) {
      if (await isTerminalIssue(id)) {
        res.status(409).json({ message: 'Resolved or closed issues cannot be upvoted.' });
        return;
      }
      res.status(403).json({
        message: `Quota Exceeded: You have reached your maximum limit of ${YEARLY_QUOTA_LIMIT} upvotes for this calendar year.`,
        quotaType: 'UPVOTES',
        upvotesLeft: 0,
      });
      return;
    }

    let updatedIssue: IIssue | null;
    try {
      updatedIssue = await Issue.findOneAndUpdate(
        { ...OPEN_STATUS_FILTER, _id: id, upvotedBy: { $ne: reservedUser._id } },
        {
          $addToSet: { upvotedBy: reservedUser._id },
          $inc: { upvotes: 1 },
        },
        { new: true },
      );
    } catch (error) {
      await User.updateOne({ _id: reservedUser._id }, { $inc: { upvotesCountYear: -1 } });
      throw error;
    }

    if (!updatedIssue) {
      await User.updateOne({ _id: reservedUser._id }, { $inc: { upvotesCountYear: -1 } });
      const issueExists = await Issue.exists({ _id: id });
      if (!issueExists) {
        res.status(404).json({ message: 'Issue not found' });
        return;
      }
      if (await isTerminalIssue(id)) {
        res.status(409).json({ message: 'Resolved or closed issues cannot be upvoted.' });
        return;
      }
      res.status(400).json({ message: 'You have already upvoted this issue' });
      return;
    }

    const populatedIssue = await updatedIssue.populate('userId', PUBLIC_REPORTER_FIELDS);

    res.status(200).json({
      message: 'Upvoted successfully',
      issue: publicIssue(populatedIssue, req.user?._id),
      userQuota: {
        postsCountYear: reservedUser.postsCountYear,
        upvotesCountYear: reservedUser.upvotesCountYear,
        postsLeft: Math.max(0, YEARLY_QUOTA_LIMIT - reservedUser.postsCountYear),
        upvotesLeft: Math.max(0, YEARLY_QUOTA_LIMIT - reservedUser.upvotesCountYear),
      },
    });
  } catch (error: any) {
    res.status(500).json({ message: 'Failed to upvote issue', error: error.message });
  }
};

export const getLocationTree = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const issues = await Issue.find({}, 'location');

    const tree: Record<string, Record<string, Record<string, Record<string, string[]>>>> = {};

    issues.forEach((issue) => {
      const { country, state, district, city, locality } = issue.location;
      if (!country) return;

      if (!tree[country]) tree[country] = {};
      if (!tree[country][state]) tree[country][state] = {};
      if (!tree[country][state][district]) tree[country][state][district] = {};
      if (!tree[country][state][district][city]) tree[country][state][district][city] = [];

      if (!tree[country][state][district][city].includes(locality)) {
        tree[country][state][district][city].push(locality);
      }
    });

    res.status(200).json(tree);
  } catch (error: any) {
    res.status(500).json({ message: 'Failed to fetch location hierarchy', error: error.message });
  }
};

// ─── Types for checkDuplicates ────────────────────────────────────────────────

type DupTier = 'none' | 'low' | 'medium' | 'high';
type AiStatus = 'not_needed' | 'ok' | 'unavailable';

function scoreTier(score: number): DupTier {
  // Strictly greater than — a score exactly equal to a threshold is NOT above it.
  if (score > DUP_HIGH_THRESHOLD)   return 'high';
  if (score > DUP_MEDIUM_THRESHOLD) return 'medium';
  return 'low';
}

/**
 * POST /api/issues/check-duplicates
 *
 * Read-only check the frontend calls BEFORE creating a new issue.
 * Never writes to the database.
 * AI failures always degrade gracefully to { tier:'none', aiStatus:'unavailable' }.
 *
 * Injected client parameter is used by tests; production uses the default singleton.
 */
export function createCheckDuplicatesHandler(aiClient: AiClient = defaultAiClient): RequestHandler {
 return async (req, res): Promise<void> => {
  try {
  const authenticatedReq = req as AuthenticatedRequest;
  if (!authenticatedReq.user) {
    res.status(401).json({ message: 'Authentication required' });
    return;
  }

  const requestStart = Date.now();
  const userId = String(authenticatedReq.user._id);

  // ── Input validation ────────────────────────────────────────────────────────
  const { category, label, description, location } = authenticatedReq.body as {
    category?: unknown;
    label?: unknown;
    description?: unknown;
    location?: unknown;
  };

  if (typeof category !== 'string' || !category.trim()) {
    res.status(400).json({ message: 'Field "category" must be a non-empty string.' });
    return;
  }
  if (typeof label !== 'string' || !label.trim()) {
    res.status(400).json({ message: 'Field "label" must be a non-empty string.' });
    return;
  }
  if (typeof description !== 'string' || description.trim().length < MIN_DESCRIPTION_LENGTH) {
    res.status(400).json({
      message: `Field "description" must be a string with at least ${MIN_DESCRIPTION_LENGTH} characters after trimming.`,
    });
    return;
  }
  if (typeof location !== 'object' || location === null) {
    res.status(400).json({ message: 'Field "location" must be an object with latitude and longitude.' });
    return;
  }
  const { latitude, longitude } = location as Record<string, unknown>;
  if (
    typeof latitude !== 'number' ||
    !Number.isFinite(latitude) ||
    latitude < -90 ||
    latitude > 90
  ) {
    res.status(400).json({ message: 'Field "location.latitude" must be a finite number in [-90, 90].' });
    return;
  }
  if (
    typeof longitude !== 'number' ||
    !Number.isFinite(longitude) ||
    longitude < -180 ||
    longitude > 180
  ) {
    res.status(400).json({ message: 'Field "location.longitude" must be a finite number in [-180, 180].' });
    return;
  }

  const trimmedCategory    = category.trim();
  const trimmedLabel       = label.trim();
  const trimmedDescription = description.trim();

  // ── Candidate query ─────────────────────────────────────────────────────────
  // Exact category + label match, within DUPLICATE_RADIUS_METERS using $near.
  // Do NOT use $near inside countDocuments or aggregation.
  const candidates = await Issue.find({
    ...OPEN_STATUS_FILTER,
    isSample: { $ne: true },
    category: trimmedCategory,
    label: trimmedLabel,
    'location.coordinates': {
      $near: {
        $geometry: { type: 'Point', coordinates: [longitude, latitude] },
        $maxDistance: DUPLICATE_RADIUS_METERS,
      },
    },
  })
    .limit(DUPLICATE_MAX_CANDIDATES)
    .lean<{
      _id: import('mongoose').Types.ObjectId;
      description: string;
      category: string;
      label: string;
      location: import('../models/Issue.js').ILocation;
      upvotes: number;
      upvotedBy: import('mongoose').Types.ObjectId[];
      userId: import('mongoose').Types.ObjectId;
      photoUrl?: string;
      createdAt: Date;
    }[]>();

  // ── No candidates → skip AI ─────────────────────────────────────────────────
  if (candidates.length === 0) {
    const durationMs = Date.now() - requestStart;
    console.info(
      JSON.stringify({
        event: 'duplicate_check',
        candidateCount: 0,
        bestScore: null,
        tier: 'none',
        aiStatus: 'not_needed',
        durationMs,
      }),
    );
    res.status(200).json({
      tier: 'none',
      aiStatus: 'not_needed',
      candidateCount: 0,
      bestScore: null,
      matches: [],
    });
    return;
  }

  // ── Call the AI scoring service ─────────────────────────────────────────────
  const aiCandidates = candidates.map((c) => ({
    id: String(c._id),
    description: c.description, // compare descriptions only — not category/label/location
  }));

  let aiStatus: AiStatus = 'ok';
  let scoredMap = new Map<string, number>();

  try {
    const results = await aiClient.scoreDuplicates(trimmedDescription, aiCandidates);
    for (const r of results) {
      scoredMap.set(r.id, r.score);
    }
  } catch (err: unknown) {
    if (err instanceof AiClientError) {
      // AI failure policy: always degrade gracefully — never medium/high, never 5xx/409.
      const durationMs = Date.now() - requestStart;
      console.info(
        JSON.stringify({
          event: 'duplicate_check',
          candidateCount: candidates.length,
          bestScore: null,
          tier: 'none',
          aiStatus: 'unavailable',
          durationMs,
        }),
      );
      res.status(200).json({
        tier: 'none',
        aiStatus: 'unavailable',
        candidateCount: candidates.length,
        bestScore: null,
        matches: [],
      });
      return;
    }
    // Unexpected error — rethrow so Express catches it.
    throw err;
  }

  // ── Score, tier, and assemble matches ───────────────────────────────────────
  // Build per-candidate scored records.
  const scored = candidates.map((c) => {
    const id    = String(c._id);
    const score = scoredMap.get(id) ?? -1; // shouldn't happen after strict AI validation
    const tier  = scoreTier(score);
    const dm    = Math.round(
      distanceMeters(latitude, longitude, c.location.latitude, c.location.longitude)
    );
    return {
      id,
      description: c.description,
      category: c.category,
      label: c.label,
      locality: c.location.locality,
      photoUrl: c.photoUrl ?? '',
      upvotes: c.upvotes,
      hasUpvoted: c.upvotedBy.some((uid) => String(uid) === userId),
      isOwn: String(c.userId) === userId,
      distanceMeters: dm,
      similarityScore: Math.round(score * 1000) / 1000, // 3 decimal places
      rawScore: score,
      tier,
      createdAt: c.createdAt,
    };
  });

  // Overall tier is determined by the best-scoring candidate.
  const rawBestScore = scored.reduce<number | null>(
    (best, s) => (best === null || s.rawScore > best ? s.rawScore : best),
    null,
  );
  const bestScore = rawBestScore !== null ? Math.round(rawBestScore * 1000) / 1000 : null;
  const overallTier: DupTier = rawBestScore !== null ? scoreTier(rawBestScore) : 'none';

  // matches = only medium/high candidates, sorted by score desc, max 5.
  // upvotedBy is excluded from the response (we computed hasUpvoted above).
  // NEVER return the upvotedBy array or any other user's id.
  const matches = scored
    .filter((s) => s.tier === 'medium' || s.tier === 'high')
    .sort((a, b) => b.rawScore - a.rawScore)
    .slice(0, 5);
  const responseMatches = matches.map(({ rawScore: _rawScore, ...match }) => match);

  const durationMs = Date.now() - requestStart;
  console.info(
    JSON.stringify({
      event: 'duplicate_check',
      candidateCount: candidates.length,
      bestScore: bestScore !== null ? Math.round(bestScore * 1000) / 1000 : null,
      tier: overallTier,
      aiStatus,
      durationMs,
    }),
  );

  res.status(200).json({
    tier: overallTier,
    aiStatus,
    candidateCount: candidates.length,
    bestScore,
    matches: responseMatches,
  });
  } catch (error: unknown) {
    const errorName = error instanceof Error ? error.name : typeof error;
    console.error(JSON.stringify({ event: 'duplicate_check_error', errorName }));
    res.status(500).json({ message: 'Failed to check for duplicates' });
  }
 };
}

export const checkDuplicates: RequestHandler = createCheckDuplicatesHandler();


export const searchReports: RequestHandler = async (req, res) => {
  try {
    const { query, filter } = reportSearchQuery(req.query.q);
    if (query.length < 2) { res.json([]); return; }
    const matches = await Issue.find(filter)
      .select('_id reference description category label location.city location.locality status')
      .sort({ upvotes: -1, createdAt: -1, _id: -1 }).limit(5).lean();
    res.json(matches);
  } catch (error) {
    if (error instanceof IssueApiError) { res.status(error.status).json({ message: error.message }); return; }
    res.status(500).json({ message: 'Search unavailable.' });
  }
};
