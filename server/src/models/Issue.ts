import { ISSUE_STATUSES, IssueStatus } from '../services/issueStatus.js';
import mongoose, { Schema, Document } from 'mongoose';

export type SeverityType = 'Low' | 'Medium' | 'High';

export interface ILocation {
  type: 'Point';
  coordinates: [number, number]; // [longitude, latitude]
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
  reference?: string;
  isSample: boolean;
  status: IssueStatus;
  municipalityId?: mongoose.Types.ObjectId | null;
  resolution?: {
    remarks?: string;
    evidenceUrl?: string;
    resolvedAt?: Date;
    resolvedBy?: mongoose.Types.ObjectId;
  };
  /** Primary category (main tier) */
  category: string;
  /** Secondary label (sub-tier) */
  label: string;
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
    type: { type: String, enum: ['Point'], default: 'Point', required: true },
    coordinates: {
      type: [Number],
      required: true,
      validate: {
        validator: (value: unknown): boolean =>
          Array.isArray(value) &&
          value.length === 2 &&
          value.every((coordinate) => typeof coordinate === 'number' && Number.isFinite(coordinate)) &&
          value[0] >= -180 &&
          value[0] <= 180 &&
          value[1] >= -90 &&
          value[1] <= 90,
        message: 'Coordinates must be a valid [longitude, latitude] pair.',
      },
    }, // [longitude, latitude]
    latitude: {
      type: Number,
      required: true,
      validate: {
        validator: (value: unknown): boolean => typeof value === 'number' && Number.isFinite(value) && value >= -90 && value <= 90,
        message: 'Latitude must be a finite number between -90 and 90.',
      },
    },
    longitude: {
      type: Number,
      required: true,
      validate: {
        validator: (value: unknown): boolean => typeof value === 'number' && Number.isFinite(value) && value >= -180 && value <= 180,
        message: 'Longitude must be a finite number between -180 and 180.',
      },
    },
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
    reference: { type: String, unique: true, sparse: true, immutable: true, match: /^AP-\d{4,}$/ },
    status: { type: String, enum: ISSUE_STATUSES, default: 'Reported', index: true },
    municipalityId: { type: Schema.Types.ObjectId, default: null },
    resolution: {
      type: new Schema({
        remarks: String,
        evidenceUrl: String,
        resolvedAt: Date,
        resolvedBy: { type: Schema.Types.ObjectId, ref: 'User' },
      }, { _id: false }),
      required: false,
    },
    isSample: { type: Boolean, default: false },
    /** Primary category (main tier, e.g. "Infrastructure & Roads") */
    category: { type: String, required: true, trim: true, index: true },
    /** Secondary label (sub-tier, e.g. "Potholes / Damaged roads") */
    label: { type: String, required: true, trim: true, index: true },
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

IssueSchema.pre('validate', function () {
  const location = (this as unknown as { location?: ILocation }).location;
  if (location) {
    location.type = 'Point';
    location.coordinates = [location.longitude, location.latitude];
  }
});

//geospatial radius checking ($near)
IssueSchema.index({ 'location.coordinates': '2dsphere' });

export const Issue = mongoose.model<IIssue>('Issue', IssueSchema);
