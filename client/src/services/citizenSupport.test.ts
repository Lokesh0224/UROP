import { afterEach, describe, expect, it, vi } from 'vitest';
import { authAPI, issueAPI } from './api';
import { supportIssue, SupportConflictError } from './citizenSupport';
import { Issue, UserProfile } from '../types';
import { closedSupportMessage } from '../utils/upvoteState';

const quota = { postsCountYear: 1, upvotesCountYear: 2, postsLeft: 9, upvotesLeft: 8 };
const issue = { _id: 'report-id', hasUpvoted: true, status: 'Reported' } as Issue;
const callbacks = () => ({ onIssue: vi.fn(), onQuota: vi.fn() });
afterEach(() => vi.restoreAllMocks());
describe('citizen support and 409 recovery', () => {
  it('uses the successful response without optimistic counters or another fetch', async () => {
    vi.spyOn(issueAPI, 'upvoteIssue').mockResolvedValue({ message: 'Upvoted', issue, userQuota: quota });
    const refresh = vi.spyOn(issueAPI, 'getIssueById'); const cb = callbacks();
    await supportIssue(issue._id, cb);
    expect(cb.onIssue).toHaveBeenCalledWith(issue); expect(cb.onQuota).toHaveBeenCalledWith(quota); expect(refresh).not.toHaveBeenCalled();
  });
  it.each(['Resolved', 'Closed'] as const)('refreshes a stale %s report and refunded quota before returning the friendly conflict', async status => {
    vi.spyOn(issueAPI, 'upvoteIssue').mockRejectedValue({ response: { status: 409 } });
    const refreshed = { ...issue, status, hasUpvoted: false };
    vi.spyOn(issueAPI, 'getIssueById').mockResolvedValue(refreshed);
    vi.spyOn(authAPI, 'getMe').mockResolvedValue({ user: quota as UserProfile });
    const cb = callbacks();
    await expect(supportIssue(issue._id, cb)).rejects.toMatchObject({ message: closedSupportMessage(status), response: { status: 409 }, issue: refreshed });
    expect(cb.onIssue).toHaveBeenCalledWith(refreshed); expect(cb.onQuota).toHaveBeenCalledWith(quota);
    expect(issueAPI.getIssueById).toHaveBeenCalledWith(issue._id);
  });
  it('still refreshes quota if refreshing the issue fails', async () => {
    vi.spyOn(issueAPI, 'upvoteIssue').mockRejectedValue({ response: { status: 409 } });
    vi.spyOn(issueAPI, 'getIssueById').mockRejectedValue(new Error('offline'));
    vi.spyOn(authAPI, 'getMe').mockResolvedValue({ user: quota as UserProfile });
    const cb = callbacks();
    await expect(supportIssue(issue._id, cb)).rejects.toBeInstanceOf(SupportConflictError);
    expect(cb.onQuota).toHaveBeenCalledWith(quota); expect(cb.onIssue).not.toHaveBeenCalled();
  });
  it('still refreshes the badge if refreshing quota fails, without decrementing the displayed quota', async () => {
    vi.spyOn(issueAPI, 'upvoteIssue').mockRejectedValue({ response: { status: 409 } });
    vi.spyOn(issueAPI, 'getIssueById').mockResolvedValue({ ...issue, status: 'Closed' });
    vi.spyOn(authAPI, 'getMe').mockRejectedValue(new Error('offline'));
    const cb = callbacks(); await expect(supportIssue(issue._id, cb)).rejects.toBeInstanceOf(SupportConflictError);
    expect(cb.onIssue).toHaveBeenCalledOnce(); expect(cb.onQuota).not.toHaveBeenCalled();
  });
  it.each([400, 403, 500])('preserves existing non-409 behavior for %s', async status => {
    const error = { response: { status } }; vi.spyOn(issueAPI, 'upvoteIssue').mockRejectedValue(error);
    const refresh = vi.spyOn(authAPI, 'getMe');
    await expect(supportIssue(issue._id, callbacks())).rejects.toBe(error); expect(refresh).not.toHaveBeenCalled();
  });
});
