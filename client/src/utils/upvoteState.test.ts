import { describe, expect, it } from 'vitest';
import { ISSUE_STATUSES } from '../types';
import { closedSupportMessage, upvoteErrorMessage, upvoteState } from './upvoteState';

const combinations = [undefined, ...ISSUE_STATUSES].flatMap(status => [false, true].flatMap(hasUpvoted => [false, true].flatMap(isOwn => [0, 1].flatMap(remainingQuota => [false, true].map(blockOwn => ({ status, hasUpvoted, isOwn, remainingQuota, blockOwn }))))));
describe('citizen upvote eligibility', () => {
  it.each(combinations)('status=$status voted=$hasUpvoted own=$isOwn quota=$remainingQuota blockOwn=$blockOwn', input => {
    const expected = input.status === 'Resolved' || input.status === 'Closed' ? 'closed-to-support'
      : input.blockOwn && input.isOwn ? 'own' : input.hasUpvoted ? 'already-upvoted' : input.remainingQuota === 0 ? 'quota-exhausted' : null;
    expect(upvoteState(input)).toEqual({ canUpvote: expected === null, reason: expected });
  });
  it('treats missing hasUpvoted as false and missing status as open', () => {
    expect(upvoteState({})).toEqual({ canUpvote: true, reason: null });
    expect(upvoteState({ hasUpvoted: undefined, status: undefined })).toEqual(upvoteState({ hasUpvoted: false, status: 'Reported' }));
  });
  it('preserves regular self-support and duplicate-only own-report blocking', () => {
    expect(upvoteState({ isOwn: true }).canUpvote).toBe(true);
    expect(upvoteState({ isOwn: true, blockOwn: true }).reason).toBe('own');
  });
  it('blocks a stale terminal duplicate when refreshed status is unavailable', () => expect(upvoteState({ supportClosed: true }).reason).toBe('closed-to-support'));
  it.each([undefined, 'Resolved', 'Closed'] as const)('maps 409 to the same friendly message for %s', status => {
    expect(upvoteErrorMessage({ response: { status: 409, data: { message: 'Raw server error' } } }, status)).toBe(closedSupportMessage(status));
  });
  it('preserves non-conflict messages', () => {
    expect(upvoteErrorMessage({ response: { status: 403, data: { message: 'Quota exceeded' } } })).toBe('Quota exceeded');
  });
});
