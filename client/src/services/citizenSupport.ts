import { Issue, UserQuotaUpdate } from '../types';
import { authAPI, issueAPI } from './api';
import { upvoteErrorMessage } from '../utils/upvoteState';

export class SupportConflictError extends Error {
  readonly response = { status: 409 };
  constructor(public issue?: Issue) { super(upvoteErrorMessage({ response: { status: 409 } }, issue?.status)); }
}
export async function supportIssue(id: string, callbacks: { onIssue: (issue: Issue) => void; onQuota: (quota: UserQuotaUpdate) => void }): Promise<void> {
  try {
    const result = await issueAPI.upvoteIssue(id);
    callbacks.onIssue(result.issue); callbacks.onQuota(result.userQuota);
  } catch (error) {
    if ((error as { response?: { status?: number } })?.response?.status !== 409) throw error;
    // Independent recovery: a failed issue refresh must not prevent quota reconciliation.
    const [issue, profile] = await Promise.allSettled([issueAPI.getIssueById(id), authAPI.getMe()]);
    if (issue.status === 'fulfilled') callbacks.onIssue(issue.value);
    if (profile.status === 'fulfilled') callbacks.onQuota(profile.value.user);
    throw new SupportConflictError(issue.status === 'fulfilled' ? issue.value : undefined);
  }
}
