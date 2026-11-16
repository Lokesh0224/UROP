import { IssueStatus } from '../types';

export type UpvoteReason = 'already-upvoted' | 'closed-to-support' | 'own' | 'quota-exhausted' | null;
export const isTerminalStatus = (status?: IssueStatus) => status === 'Resolved' || status === 'Closed';
export function upvoteState(input: { status?: IssueStatus; hasUpvoted?: boolean; isOwn?: boolean; blockOwn?: boolean; remainingQuota?: number; supportClosed?: boolean }): { canUpvote: boolean; reason: UpvoteReason } {
  // Terminal state takes priority so the explanation remains visible even for prior voters.
  const reason: UpvoteReason = isTerminalStatus(input.status) || input.supportClosed ? 'closed-to-support'
    : input.blockOwn && input.isOwn ? 'own'
    : (input.hasUpvoted ?? false) ? 'already-upvoted'
    : input.remainingQuota !== undefined && input.remainingQuota <= 0 ? 'quota-exhausted' : null;
  return { canUpvote: reason === null, reason };
}
export function closedSupportMessage(status?: IssueStatus): string {
  return status === 'Resolved' ? 'This issue is resolved and no longer accepts support.'
    : status === 'Closed' ? 'This issue is closed and no longer accepts support.'
    : 'This issue is resolved or closed and no longer accepts support.';
}
export function upvoteErrorMessage(error: unknown, status?: IssueStatus): string {
  const value = error as { response?: { status?: number; data?: { message?: unknown } }; message?: unknown } | null;
  if (value?.response?.status === 409) return closedSupportMessage(status);
  if (typeof value?.response?.data?.message === 'string') return value.response.data.message;
  return typeof value?.message === 'string' ? value.message : 'Could not add support. Please try again.';
}
