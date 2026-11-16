import { describe, expect, it } from 'vitest';
import { Issue } from '../types';
import { citizenUpdates, isOwnIssue, matchesIssueTab, updateDate } from './citizenUpdates';
const report = (id: string, values: Partial<Issue> = {}) => ({ _id: id, userId: { _id: 'me', name: 'Resident' }, createdAt: '2026-01-01', updatedAt: '2026-01-02', status: 'Acknowledged', ...values } as Issue);
describe('citizen updates and My Issues tabs', () => {
  it('includes only owned reports with recorded non-Reported status', () => {
    const data = [report('missing', { status: undefined }), report('reported', { status: 'Reported' }), report('other', { userId: { _id: 'other', name: 'Other' } as Issue['userId'] }), report('owned'), report('closed', { status: 'Closed' })];
    expect(citizenUpdates(data, ['me']).map(i => i._id)).toEqual(['closed', 'owned']);
    expect(citizenUpdates(data, [])).toEqual([]);
  });
  it('orders by updatedAt descending', () => {
    expect(citizenUpdates([report('older'), report('newer', { updatedAt: '2026-02-01' })], ['me']).map(i => i._id)).toEqual(['newer', 'older']);
  });
  it('uses resolvedAt for Resolved issues, not later upvote/update timestamps', () => {
    const resolved = report('resolved', { status: 'Resolved', updatedAt: '2026-12-01', resolution: { resolvedAt: '2026-01-03' } });
    expect(updateDate(resolved)).toBe('2026-01-03');
    expect(citizenUpdates([resolved, report('in-progress', { updatedAt: '2026-02-01' })], ['me']).map(i => i._id)).toEqual(['in-progress', 'resolved']);
  });
  it('uses deterministic creation-date and ID tie breakers without mutating input', () => {
    const data = [report('b'), report('a'), report('new-created', { createdAt: '2026-01-02' })];
    expect(citizenUpdates(data, ['me']).map(i => i._id)).toEqual(['new-created', 'a', 'b']);
    expect(data.map(i => i._id)).toEqual(['b', 'a', 'new-created']);
  });
  it('falls back to creation date if an old issue lacks updatedAt', () => {
    const legacy = report('legacy', { updatedAt: undefined });
    expect(updateDate(legacy)).toBe(legacy.createdAt);
  });
  it('Open includes missing status as Reported and excludes both terminal statuses', () => {
    for (const status of [undefined, 'Reported', 'Acknowledged', 'In Progress'] as const) expect(matchesIssueTab({ status }, 'open')).toBe(true);
    for (const status of ['Resolved', 'Closed'] as const) { expect(matchesIssueTab({ status }, 'open')).toBe(false); expect(matchesIssueTab({ status }, 'terminal')).toBe(true); }
    expect(matchesIssueTab({}, 'all')).toBe(true);
  });
  it('handles legacy raw reporter IDs without matching absent identities', () => {
    expect(isOwnIssue(report('raw', { userId: 'me' as unknown as Issue['userId'] }), ['me'])).toBe(true);
    expect(isOwnIssue(report('absent', { userId: null as unknown as Issue['userId'] }), [undefined])).toBe(false);
  });
});
