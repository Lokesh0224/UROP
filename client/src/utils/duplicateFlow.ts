import { upvoteState } from './upvoteState';
import { DuplicateCheckResponse, DuplicateMatch } from '../types';

// Keep this value in sync with the backend MIN_DESCRIPTION_LENGTH environment variable.
export const MIN_DESCRIPTION_LENGTH = 25;

export const meetsMinimumDescriptionLength = (description: string) =>
  description.trim().length >= MIN_DESCRIPTION_LENGTH;

export const shouldShowDuplicatePanel = (response: DuplicateCheckResponse): boolean =>
  response.aiStatus !== 'unavailable' &&
  (response.tier === 'medium' || response.tier === 'high') &&
  response.matches.length > 0;

export type UpvoteButtonState = 'own' | 'already-upvoted' | 'closed-to-support' | 'quota-exhausted' | 'available';
export const getUpvoteButtonState = (match: DuplicateMatch, quotaExhausted: boolean): UpvoteButtonState => {
  const decision = upvoteState({ status: match.status, hasUpvoted: match.hasUpvoted, isOwn: match.isOwn, blockOwn: true, remainingQuota: quotaExhausted ? 0 : 1, supportClosed: match.supportClosed });
  return decision.reason ?? 'available';
};

export const canSubmitAnyway = (response: DuplicateCheckResponse, quotaExhausted: boolean): boolean => {
  if (response.matches.length === 0) return false;
  if (response.tier === 'medium') return true;
  if (response.tier !== 'high' || !quotaExhausted) return false;
  return response.matches.every((match) => getUpvoteButtonState(match, quotaExhausted) === 'quota-exhausted');
};

export const getBlockMessage = (
  response: DuplicateCheckResponse,
  quotaExhausted: boolean
): string | null => {
  if (response.matches.length === 0 || response.tier !== 'high') return null;
  const states = response.matches.map((match) => getUpvoteButtonState(match, quotaExhausted));
  if (states.includes('own')) return "You've already reported this issue.";
  if (states.includes('already-upvoted')) return "You've already upvoted a matching report.";
  if (states.includes('closed-to-support') && !states.includes('available')) return 'Some matching reports no longer accept support. Choose Edit my report to check for current matches.';
  if (states.every((state) => state === 'quota-exhausted')) {
    return "You've used all your upvotes for this year. If this is a different issue you can still submit it.";
  }
  return 'Upvote the matching report to support it.';
};

export const getApiErrorMessage = (err: unknown): string => {
  if (err && typeof err === 'object') {
    const error = err as { response?: { data?: { message?: unknown } }; message?: unknown };
    if (typeof error.response?.data?.message === 'string' && error.response.data.message.trim()) return error.response.data.message;
    if (typeof error.message === 'string' && error.message.trim()) return error.message;
  }
  return 'Something went wrong. Please try again.';
};
