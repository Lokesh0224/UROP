import mongoose, { Schema, Document } from 'mongoose';

export type SeverityType = 'Low' | 'Medium' | 'High';

export interface ILocation {
  latitude: number;
  longitude: number;
  country: string;
  state: string;
  district: string;
  city: string;
  locality: string;
}

export interface IIssue extends Document {
  _id: mongoose.Types.ObjectId;
  userId: mongoose.Types.ObjectId;
  photoUrl?: string;
  description: string;
  severity: SeverityType;
  location: ILocation;
  upvotes: number;
  upvotedBy: mongoose.Types.ObjectId[];
  createdAt: Date;
  updatedAt: Date;
}

const LocationSchema = new Schema(
  {
    latitude: { type: Number, required: true },
    longitude: { type: Number, required: true },
    country: { type: String, required: true, index: true },
    state: { type: String, required: true, index: true },
    district: { type: String, required: true, index: true },
    city: { type: String, required: true, index: true },
    locality: { type: String, required: true, index: true },
  },
  { _id: false }
);

const IssueSchema: Schema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    photoUrl: { type: String, required: false, default: '' },
    description: { type: String, required: true },
    severity: {
      type: String,
      enum: ['Low', 'Medium', 'High'],
      required: true,
      default: 'Medium',
    },
    location: { type: LocationSchema, required: true },
    upvotes: { type: Number, default: 0 },
    upvotedBy: [{ type: Schema.Types.ObjectId, ref: 'User' }],
  },
  { timestamps: true }
);

export const Issue = mongoose.model<IIssue>('Issue', IssueSchema);
