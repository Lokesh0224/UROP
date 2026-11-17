import { cloudEvidenceId } from './cloudinary.js';
import { canonicalEvidenceUrl } from './uploads.js';
import mongoose from 'mongoose';
import { Issue, IIssue } from '../models/Issue.js';
import { IssueEvent } from '../models/IssueEvent.js';
import { ALLOWED_TRANSITIONS, canTransition, ISSUE_STATUSES, IssueStatus } from './issueStatus.js';
import { IssueApiError, validateIssueId, getMutableIssue, issueScope, statusCondition } from './issueQuery.js';

export function messageText(value: unknown, min: number, field: string): string {
  if (typeof value !== 'string' || value.trim().length < min || value.trim().length > 2000) {
    throw new IssueApiError(400, `${field} must contain ${min}-2000 characters.`);
  }
  return value.trim();
}
export function evidencePath(value: unknown): string | undefined {
  if (value === undefined) return undefined;
  if (typeof value !== 'string' || value.length > 500) throw new IssueApiError(400, 'Invalid evidenceUrl.');
  if (cloudEvidenceId(value)) return value;
  // Decode repeatedly to reject encoded traversal, separators and query/fragment tricks.
  let decoded = value;
  try {
    for (let i = 0; i < 5; i++) {
      const next = decodeURIComponent(decoded);
      if (next === decoded) break;
      decoded = next;
    }
  } catch { throw new IssueApiError(400, 'Invalid evidenceUrl.'); }
  if (!/^\/(?:api\/)?uploads\/[^\s]+$/.test(value) || /\.\.|[\\:#?%\x00-\x20\x7f]/.test(decoded)) {
    throw new IssueApiError(400, 'evidenceUrl must be a relative upload path without traversal.');
  }
  return value;
}

// A version condition also protects compensation from an intervening status mutation (including ABA).
const versionCondition = (issue: IIssue) => {
  const version = issue.get('__v') as number | undefined;
  return version === undefined ? { __v: { $exists: false } } : { __v: version };
};
async function mutateWithEvent(before: IIssue, to: IssueStatus, actorId: mongoose.Types.ObjectId,
  type: 'status_change' | 'resolution', message?: string, resolution?: IIssue['resolution'], evidenceUrl?: string) {
  const from = before.status ?? 'Reported';
  const update: any = { $set: { status: to }, $inc: { __v: 1 } };
  if (resolution) update.$set.resolution = resolution;
  else if (from === 'Resolved' && to === 'In Progress') update.$unset = { resolution: 1 };
  const changed = await Issue.findOneAndUpdate(
    { ...issueScope(String(before._id)), ...statusCondition(from), ...versionCondition(before) },
    update, { new: true, runValidators: true },
  );
  if (!changed) {
    const current = await getMutableIssue(String(before._id));
    throw new IssueApiError(409, `Issue changed concurrently. Current status: ${current.status ?? 'Reported'}.`);
  }
  try {
    await IssueEvent.create({ issueId: before._id, actorId, actorRole: 'government', type, fromStatus: from, toStatus: to, message, evidenceUrl });
  } catch {
    try {
      const rollback: any = { $set: { status: from }, $inc: { __v: 1 } };
      if (before.resolution) rollback.$set.resolution = before.resolution;
      else rollback.$unset = { resolution: 1 };
      const reverted = await Issue.findOneAndUpdate(
        { ...issueScope(String(before._id)), ...statusCondition(to), ...versionCondition(changed) }, rollback,
        { new: true, runValidators: true },
      );
      console.error(reverted ? 'Issue event write failed; status reverted.' : 'Issue event write failed; compensation conflicted.');
    } catch { console.error('Issue event write failed; compensation failed.'); }
    throw new IssueApiError(500, 'Could not record issue history. Please reload the issue.');
  }
  return changed;
}

export async function changeIssueStatus(id: string, actorId: mongoose.Types.ObjectId, body: any) {
  validateIssueId(id);
  const to = body?.status;
  if (!ISSUE_STATUSES.includes(to)) throw new IssueApiError(400, 'Invalid status.');
  const message = body.message === undefined ? undefined : messageText(body.message, 0, 'message');
  const before = await getMutableIssue(id);
  const from = before.status ?? 'Reported';
  if (to === 'Resolved' || !canTransition(from, to)) {
    const allowed = ALLOWED_TRANSITIONS[from].filter(status => status !== 'Resolved');
    throw new IssueApiError(409, `Invalid transition. Allowed next statuses: ${allowed.join(', ') || 'none'}. Use the resolve endpoint for Resolved.`);
  }
  return mutateWithEvent(before, to, actorId, 'status_change', message);
}
export async function addOfficialComment(id: string, actorId: mongoose.Types.ObjectId, body: any) {
  validateIssueId(id);
  const message = messageText(body?.message, 1, 'message');
  await getMutableIssue(id);
  return IssueEvent.create({ issueId: id, actorId, actorRole: 'government', type: 'official_comment', message });
}
export async function resolveIssue(id: string, actorId: mongoose.Types.ObjectId, body: any, uploadsDirectory?: string) {
  validateIssueId(id);
  const remarks = messageText(body?.remarks, 10, 'remarks');
  let evidenceUrl = evidencePath(body?.evidenceUrl);
  if (evidenceUrl !== undefined) {
    try { evidenceUrl = await canonicalEvidenceUrl(evidenceUrl, uploadsDirectory); }
    catch { throw new IssueApiError(400, 'Evidence must reference an existing uploaded evidence image.'); }
  }
  const before = await getMutableIssue(id);
  const from = before.status ?? 'Reported';
  if (!canTransition(from, 'Resolved')) throw new IssueApiError(409, `Cannot resolve issue from ${from}. Allowed next statuses: ${ALLOWED_TRANSITIONS[from].join(', ') || 'none'}.`);
  return mutateWithEvent(before, 'Resolved', actorId, 'resolution', remarks,
    { remarks, evidenceUrl, resolvedAt: new Date(), resolvedBy: actorId }, evidenceUrl);
}
