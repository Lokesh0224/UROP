import { IssueEvent } from '../models/IssueEvent.js';
import { ISSUE_STATUSES } from './issueStatus.js';
import { Issue } from '../models/Issue.js';

// Negative filtering deliberately includes legacy documents without a stored status.
export const OPEN_STATUS_FILTER = { status: { $nin: ['Resolved', 'Closed'] } };

export const isTerminalIssue = async (id: string): Promise<boolean> =>
  Boolean(await Issue.exists({ _id: id, status: { $in: OPEN_STATUS_FILTER.status.$nin } }));

export const backfillIssueStatus = async (apply = false): Promise<number> => {
  const filter = { status: { $exists: false } };
  if (!apply) return Issue.countDocuments(filter);
  return (await Issue.updateMany(filter, { $set: { status: 'Reported' } })).modifiedCount;
};

// All government issue scoping lives here; no tenant rules are applied yet.
export const issueScope = (id?: string) => ({ isSample: { $ne: true }, ...(id ? { _id: id } : {}) });
export const statusCondition = (status: string) => status === 'Reported'
  ? { $or: [{ status: 'Reported' }, { status: { $exists: false } }] }
  : { status };

export class IssueApiError extends Error {
  constructor(public status: number, message: string) { super(message); }
}
export function validateIssueId(id: string): void {
  if (!/^[a-f\d]{24}$/i.test(id)) throw new IssueApiError(400, 'Invalid issue ID.');
}
export const getMutableIssue = async (id: string) => {
  validateIssueId(id);
  const issue = await Issue.findOne(issueScope(id));
  if (!issue) throw new IssueApiError(404, 'Issue not found');
  return issue;
};

const GOVERNMENT_FIELDS = '_id reference userId photoUrl isSample category label description severity location upvotes status resolution municipalityId createdAt updatedAt';
const PUBLIC_EVENT_FIELDS = 'type fromStatus toStatus message evidenceUrl createdAt actorRole -_id';

function scalar(query: Record<string, unknown>, key: string): string | undefined {
  const value = query[key];
  if (value === undefined) return undefined;
  if (typeof value !== 'string' || !value.trim()) throw new IssueApiError(400, `Invalid ${key}.`);
  return value.trim();
}
function pageNumber(query: Record<string, unknown>, key: string, fallback: number): number {
  const raw = scalar(query, key);
  if (raw === undefined) return fallback;
  if (!/^\d+$/.test(raw) || !Number.isSafeInteger(Number(raw)) || Number(raw) < 1) throw new IssueApiError(400, `Invalid ${key}.`);
  return Number(raw);
}
export async function listGovernmentIssues(query: Record<string, unknown>) {
  const page = pageNumber(query, 'page', 1);
  const limit = Math.min(pageNumber(query, 'limit', 20), 50);
  if (!Number.isSafeInteger((page - 1) * limit)) throw new IssueApiError(400, 'Invalid page.');
  const filter: any = { ...issueScope() };
  const status = scalar(query, 'status');
  if (status) {
    if (!(ISSUE_STATUSES as readonly string[]).includes(status)) throw new IssueApiError(400, 'Invalid status.');
    Object.assign(filter, statusCondition(status));
  }
  for (const key of ['category', 'severity', 'state', 'city']) {
    const value = scalar(query, key);
    if (value !== undefined) filter[key === 'state' || key === 'city' ? `location.${key}` : key] = value;
  }
  if (filter.severity && !['Low', 'Medium', 'High'].includes(filter.severity)) throw new IssueApiError(400, 'Invalid severity.');
  const q = scalar(query, 'q');
  if (q) {
    const escaped = q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    if (escaped.length > 100) throw new IssueApiError(400, 'Escaped search query must be at most 100 characters.');
    const reference = /^AP[\s-]?(\d{4,})$/i.exec(q);
    filter.$and = [...(filter.$and ?? []), reference
      ? { reference: `AP-${reference[1]}` }
      : { $or: [{ description: { $regex: escaped, $options: 'i' } }, { reference: { $regex: escaped, $options: 'i' } }] }];
  }
  const sort = scalar(query, 'sort') ?? 'newest';
  const sorts: Record<string, any> = { newest: { createdAt: -1, _id: -1 }, oldest: { createdAt: 1, _id: 1 }, upvotes: { upvotes: -1, createdAt: -1, _id: -1 } };
  if (!Object.hasOwn(sorts, sort)) throw new IssueApiError(400, 'Invalid sort.');
  const [issues, total] = await Promise.all([
    Issue.find(filter).select(GOVERNMENT_FIELDS).populate('userId', 'name -_id').sort(sorts[sort]).skip((page - 1) * limit).limit(limit),
    Issue.countDocuments(filter),
  ]);
  return { issues, page, limit, total, totalPages: Math.ceil(total / limit) };
}
export async function governmentIssueById(id: string) {
  validateIssueId(id);
  const issue = await Issue.findOne(issueScope(id)).select(GOVERNMENT_FIELDS).populate('userId', 'name -_id');
  if (!issue) throw new IssueApiError(404, 'Issue not found');
  return issue;
}
export const governmentEvents = (id: string) => IssueEvent.find({ issueId: id })
  .select('type fromStatus toStatus message evidenceUrl createdAt actorRole actorId -_id')
  .populate('actorId', 'name role -_id').sort({ createdAt: 1, _id: 1 });
export async function citizenEvents(id: string) {
  validateIssueId(id);
  const issue = await Issue.findById(id).select('isSample');
  if (!issue) throw new IssueApiError(404, 'Issue not found');
  if (issue.isSample) return [];
  return IssueEvent.find({ issueId: id }).select(PUBLIC_EVENT_FIELDS).sort({ createdAt: 1, _id: 1 });
}

export const PUBLIC_REPORTER_FIELDS = 'name avatar';
export function publicIssue(issue: any, viewerId?: unknown) {
  if (!issue) return null;
  const value = typeof issue.toObject === 'function' ? issue.toObject() : { ...issue };
  if (value.userId && typeof value.userId === 'object' && 'name' in value.userId) {
    value.userId = { _id: value.userId._id, name: value.userId.name, avatar: value.userId.avatar };
  }
  // Deprecated: retain upvotedBy until the citizen client migrates to hasUpvoted.
  value.hasUpvoted = Boolean(viewerId && value.upvotedBy?.some((id: any) => String(id._id ?? id) === String(viewerId)));
  value.status = value.status ?? 'Reported';
  if (value.resolution) {
    const { remarks, evidenceUrl, resolvedAt } = value.resolution;
    value.resolution = { remarks, evidenceUrl, resolvedAt };
  }
  return value;
}
