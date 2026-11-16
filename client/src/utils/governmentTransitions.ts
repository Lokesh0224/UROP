import { IssueStatus } from '../types';

// Client guidance only: the server is the authority for transitions and concurrent updates.
export const ALLOWED_TRANSITIONS: Readonly<Record<IssueStatus, readonly IssueStatus[]>> = {
  Reported: ['Acknowledged', 'In Progress', 'Closed'],
  Acknowledged: ['In Progress', 'Resolved', 'Closed'],
  'In Progress': ['Resolved', 'Closed'],
  Resolved: ['In Progress', 'Closed'],
  Closed: [],
};
export const nextGovernmentStatuses = (status?: IssueStatus): IssueStatus[] =>
  ALLOWED_TRANSITIONS[status ?? 'Reported'].filter(next => next !== 'Resolved');
