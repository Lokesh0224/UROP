import { Issue } from '../types';
import { isTerminalStatus } from './upvoteState';

export type IssueTab = 'all' | 'open' | 'terminal';
export function isOwnIssue(issue: Issue, userIds: readonly (string | undefined)[]): boolean {
  const reporter = typeof issue.userId === 'string' ? issue.userId : issue.userId?._id;
  return Boolean(reporter && userIds.some(id => Boolean(id) && id === reporter));
}
export function matchesIssueTab(issue: Pick<Issue, 'status'>, tab: IssueTab): boolean {
  return tab === 'all' || (tab === 'terminal' ? isTerminalStatus(issue.status) : !isTerminalStatus(issue.status));
}
const timestamp = (value?: string) => { const time = value ? Date.parse(value) : NaN; return Number.isFinite(time) ? time : 0; };
export function updateDate(issue: Issue): string {
  return (issue.status === 'Resolved' && issue.resolution?.resolvedAt) || issue.updatedAt || issue.createdAt;
}
export function citizenUpdates(issues: readonly Issue[], userIds: readonly (string | undefined)[]): Issue[] {
  return issues.filter(issue => isOwnIssue(issue, userIds) && (issue.status ?? 'Reported') !== 'Reported')
    .sort((a, b) => timestamp(updateDate(b)) - timestamp(updateDate(a)) || timestamp(b.createdAt) - timestamp(a.createdAt) || a._id.localeCompare(b._id));
}
