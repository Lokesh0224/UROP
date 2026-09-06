import mongoose, { Schema, Document } from 'mongoose';

export interface IUser extends Document {
  _id: mongoose.Types.ObjectId;
  googleId?: string;
  name: string;
  email: string;
  password?: string;
  avatar?: string;
  postsCountYear: number;
  upvotesCountYear: number;
  lastResetYear: number;
  createdAt: Date;
  updatedAt: Date;
}

const UserSchema: Schema = new Schema(
  {
    googleId: { type: String, unique: true, sparse: true },
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true },
    password: { type: String, required: false },
    avatar: { type: String, default: '' },
    postsCountYear: { type: Number, default: 0 },
    upvotesCountYear: { type: Number, default: 0 },
    lastResetYear: { type: Number, default: () => new Date().getFullYear() },
  },
  { timestamps: true }
);

export const User = mongoose.model<IUser>('User', UserSchema);
