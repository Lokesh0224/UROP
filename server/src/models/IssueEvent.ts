import mongoose, { Schema } from 'mongoose';
import { USER_ROLES, UserRole } from './User.js';
import { ISSUE_STATUSES, IssueStatus } from '../services/issueStatus.js';

export interface IIssueEvent {
  issueId: mongoose.Types.ObjectId;
  actorId: mongoose.Types.ObjectId;
  actorRole: UserRole;
  type: 'created' | 'status_change' | 'official_comment' | 'resolution';
  fromStatus?: IssueStatus;
  toStatus?: IssueStatus;
  message?: string;
  evidenceUrl?: string;
  createdAt: Date;
}

const IssueEventSchema = new Schema<IIssueEvent>({
  issueId: { type: Schema.Types.ObjectId, ref: 'Issue', required: true, index: true },
  actorId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  actorRole: { type: String, enum: USER_ROLES, required: true },
  type: { type: String, enum: ['created', 'status_change', 'official_comment', 'resolution'], required: true },
  fromStatus: { type: String, enum: ISSUE_STATUSES },
  toStatus: { type: String, enum: ISSUE_STATUSES },
  message: { type: String, maxlength: 2000 },
  evidenceUrl: String,
}, { timestamps: { createdAt: true, updatedAt: false } });

IssueEventSchema.index({ issueId: 1, createdAt: 1 });
export const IssueEvent = mongoose.model<IIssueEvent>('IssueEvent', IssueEventSchema);
