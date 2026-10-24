import mongoose, { Schema, Document } from 'mongoose';

export type SeverityType = 'Low' | 'Medium' | 'High';

export interface ILocation {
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
    coordinates: { type: [Number], required: true }, // [longitude, latitude]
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

//geospatial radius checking ($near)
IssueSchema.index({ 'location.coordinates': '2dsphere' });

export const Issue = mongoose.model<IIssue>('Issue', IssueSchema);
