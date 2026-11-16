export const ISSUE_STATUSES = ['Reported', 'Acknowledged', 'In Progress', 'Resolved', 'Closed'] as const;
export type IssueStatus = typeof ISSUE_STATUSES[number];

export const ALLOWED_TRANSITIONS: Readonly<Record<IssueStatus, readonly IssueStatus[]>> = {
  Reported: ['Acknowledged', 'In Progress', 'Closed'],
  Acknowledged: ['In Progress', 'Resolved', 'Closed'],
  'In Progress': ['Resolved', 'Closed'],
  Resolved: ['In Progress', 'Closed'],
  Closed: [],
};

export const canTransition = (from: IssueStatus | null | undefined, to: IssueStatus): boolean =>
  ALLOWED_TRANSITIONS[from ?? 'Reported']?.includes(to) ?? false;
