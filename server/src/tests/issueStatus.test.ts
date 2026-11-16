import { describe, expect, it } from 'vitest';
import { canTransition, ISSUE_STATUSES, IssueStatus } from '../services/issueStatus.js';

const expected: Record<IssueStatus, IssueStatus[]> = {
  Reported: ['Acknowledged', 'In Progress', 'Closed'],
  Acknowledged: ['In Progress', 'Resolved', 'Closed'],
  'In Progress': ['Resolved', 'Closed'],
  Resolved: ['In Progress', 'Closed'],
  Closed: [],
};
describe('issue transitions', () => {
  it.each(ISSUE_STATUSES.flatMap(from => ISSUE_STATUSES.map(to => ({ from, to }))))('$from -> $to', ({ from, to }) => {
    expect(canTransition(from, to)).toBe(expected[from].includes(to));
  });
  it.each([undefined, null])('treats missing status %s as Reported', from => {
    for (const to of ISSUE_STATUSES) expect(canTransition(from, to)).toBe(expected.Reported.includes(to));
  });
});
