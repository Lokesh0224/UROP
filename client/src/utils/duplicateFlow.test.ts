import { describe, expect, it } from 'vitest';
import { DuplicateCheckResponse, DuplicateMatch } from '../types';
import {
  canSubmitAnyway,
  getApiErrorMessage,
  getBlockMessage,
  getUpvoteButtonState,
  meetsMinimumDescriptionLength,
  MIN_DESCRIPTION_LENGTH,
  shouldShowDuplicatePanel,
} from './duplicateFlow';

const match: DuplicateMatch = {
  id: 'issue-1',
  description: 'A damaged road near the bus stop.',
  category: 'Infrastructure & Roads',
  label: 'Potholes / Damaged roads',
  locality: 'Anna Nagar',
  photoUrl: '',
  upvotes: 2,
  hasUpvoted: false,
  isOwn: false,
  distanceMeters: 120,
  similarityScore: 0.8,
  tier: 'medium',
  createdAt: '2026-10-25T00:00:00.000Z',
};

const response = (
  tier: DuplicateCheckResponse['tier'],
  aiStatus: DuplicateCheckResponse['aiStatus'],
  matches: DuplicateMatch[] = [match]
): DuplicateCheckResponse => ({ tier, aiStatus, candidateCount: matches.length, bestScore: null, matches });

describe('shouldShowDuplicatePanel', () => {
  it.each(
    (['none', 'low', 'medium', 'high'] as const).flatMap((tier) =>
      (['not_needed', 'ok', 'unavailable'] as const).map((aiStatus) => ({ tier, aiStatus }))
    )
  )('handles tier=$tier with aiStatus=$aiStatus', ({ tier, aiStatus }) => {
    expect(shouldShowDuplicatePanel(response(tier, aiStatus))).toBe(
      (tier === 'medium' || tier === 'high') && aiStatus !== 'unavailable'
    );
  });

  it.each(['medium', 'high'] as const)('does not show a panel for %s with no matches', (tier) => {
    expect(shouldShowDuplicatePanel(response(tier, 'ok', []))).toBe(false);
  });
});

describe('getUpvoteButtonState', () => {
  it('disables upvoting for the user’s own issue', () => {
    expect(getUpvoteButtonState({ ...match, isOwn: true }, false)).toBe('own');
  });

  it('disables issues the user already upvoted', () => {
    expect(getUpvoteButtonState({ ...match, hasUpvoted: true }, false)).toBe('already-upvoted');
  });

  it('disables upvoting when the quota is exhausted', () => {
    expect(getUpvoteButtonState(match, true)).toBe('quota-exhausted');
  });

  it('allows an eligible upvote', () => {
    expect(getUpvoteButtonState(match, false)).toBe('available');
  });
});

describe('High and Medium panel submit rules', () => {
  const highResponse = (...matches: DuplicateMatch[]) => response('high', 'ok', matches);

  it('always allows Medium submit and has no block message', () => {
    const mediumResponses = [
      response('medium', 'ok', [match]),
      response('medium', 'ok', [{ ...match, isOwn: true }]),
      response('medium', 'ok', [{ ...match, hasUpvoted: true }]),
    ];
    for (const medium of mediumResponses) {
      expect(canSubmitAnyway(medium, false)).toBe(true);
      expect(canSubmitAnyway(medium, true)).toBe(true);
      expect(getBlockMessage(medium, false)).toBeNull();
    }
  });

  it('blocks High submit when another user has an available match', () => {
    const high = highResponse(match);
    expect(canSubmitAnyway(high, false)).toBe(false);
    expect(getBlockMessage(high, false)).toBe('Upvote the matching report to support it.');
  });

  it('blocks High submit when a match is the user’s own report', () => {
    const high = highResponse({ ...match, isOwn: true });
    expect(canSubmitAnyway(high, true)).toBe(false);
    expect(getBlockMessage(high, true)).toBe("You've already reported this issue.");
  });

  it('blocks High submit when a match was already upvoted', () => {
    const high = highResponse({ ...match, hasUpvoted: true });
    expect(canSubmitAnyway(high, false)).toBe(false);
    expect(getBlockMessage(high, false)).toBe("You've already upvoted a matching report.");
  });

  it('allows High submit when every match is quota-exhausted', () => {
    const high = highResponse(match, { ...match, id: 'issue-2' });
    expect(canSubmitAnyway(high, true)).toBe(true);
    expect(getBlockMessage(high, true)).toBe("You've used all your upvotes for this year. If this is a different issue you can still submit it.");
  });

  it('blocks mixed High matches with own or previously supported reports', () => {
    const ownAndAvailable = highResponse({ ...match, isOwn: true }, match);
    expect(canSubmitAnyway(ownAndAvailable, true)).toBe(false);
    expect(getBlockMessage(ownAndAvailable, true)).toBe("You've already reported this issue.");

    const alreadyAndAvailable = highResponse({ ...match, hasUpvoted: true }, match);
    expect(canSubmitAnyway(alreadyAndAvailable, false)).toBe(false);
    expect(getBlockMessage(alreadyAndAvailable, false)).toBe("You've already upvoted a matching report.");

    const exhaustedAndOwn = highResponse({ ...match, isOwn: true }, match);
    expect(canSubmitAnyway(exhaustedAndOwn, true)).toBe(false);
    expect(getBlockMessage(exhaustedAndOwn, true)).toBe("You've already reported this issue.");

    const exhaustedAndAlready = highResponse({ ...match, hasUpvoted: true }, match);
    expect(canSubmitAnyway(exhaustedAndAlready, true)).toBe(false);
    expect(getBlockMessage(exhaustedAndAlready, true)).toBe("You've already upvoted a matching report.");

    const ownAndAlready = highResponse({ ...match, isOwn: true }, { ...match, id: 'issue-2', hasUpvoted: true });
    expect(getBlockMessage(ownAndAlready, false)).toBe("You've already reported this issue.");
  });

  it('defensively blocks empty match lists and returns no panel message', () => {
    const emptyHigh = response('high', 'ok', []);
    const emptyMedium = response('medium', 'ok', []);
    expect(canSubmitAnyway(emptyHigh, true)).toBe(false);
    expect(canSubmitAnyway(emptyMedium, false)).toBe(false);
    expect(getBlockMessage(emptyHigh, false)).toBeNull();
    expect(getBlockMessage(emptyMedium, false)).toBeNull();
  });
});

describe('getApiErrorMessage', () => {
  it('prefers the server message from an axios-style error', () => {
    expect(getApiErrorMessage({ response: { data: { message: 'Quota reached' } }, message: 'Request failed' })).toBe('Quota reached');
  });

  it('uses a plain Error message', () => {
    expect(getApiErrorMessage(new Error('Network unavailable'))).toBe('Network unavailable');
  });

  it('uses a generic fallback for unknown values', () => {
    expect(getApiErrorMessage(null)).toBe('Something went wrong. Please try again.');
  });
});

describe('minimum description length', () => {
  it('requires the trimmed description to have at least the shared minimum length', () => {
    expect(MIN_DESCRIPTION_LENGTH).toBe(25);
    expect(meetsMinimumDescriptionLength('x'.repeat(24))).toBe(false);
    expect(meetsMinimumDescriptionLength(`  ${'x'.repeat(25)}  `)).toBe(true);
    expect(meetsMinimumDescriptionLength(' '.repeat(40))).toBe(false);
  });
});

it('treats a missing match hasUpvoted as false', () => {
  expect(getUpvoteButtonState({ ...match, hasUpvoted: undefined } as unknown as DuplicateMatch, false)).toBe('available');
});
it('blocks stale resolved/closed duplicate support even when quota and other rules permit it', () => {
  for (const status of ['Resolved', 'Closed'] as const) expect(getUpvoteButtonState({ ...match, status }, false)).toBe('closed-to-support');
  expect(getUpvoteButtonState({ ...match, supportClosed: true }, false)).toBe('closed-to-support');
});

it('guides users to recheck stale terminal matches instead of asking them to support disabled reports', () => {
  expect(getBlockMessage({ ...response('high', 'ok'), matches: [{ ...match, supportClosed: true }] }, false)).toContain('Edit my report');
});
