import { describe, expect, it } from 'vitest';
import { ISSUE_STATUSES } from '../types';
import { nextGovernmentStatuses } from './governmentTransitions';

describe('government next statuses', () => {
  it.each([
    ['Reported', ['Acknowledged', 'In Progress', 'Closed']], ['Acknowledged', ['In Progress', 'Closed']],
    ['In Progress', ['Closed']], ['Resolved', ['In Progress', 'Closed']], ['Closed', []],
  ] as const)('%s offers the permitted non-resolution actions', (status, expected) => expect(nextGovernmentStatuses(status)).toEqual(expected));
  it.each(ISSUE_STATUSES)('never offers Resolved or the same status from %s', status => {
    expect(nextGovernmentStatuses(status)).not.toContain('Resolved'); expect(nextGovernmentStatuses(status)).not.toContain(status);
  });
  it('treats legacy missing status as Reported', () => expect(nextGovernmentStatuses()).toEqual(nextGovernmentStatuses('Reported')));
});
