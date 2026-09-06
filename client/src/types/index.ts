export type SeverityType = 'Low' | 'Medium' | 'High' | 'Critical';

export interface LocationData {
  latitude: number;
  longitude: number;
  country: string;
  state: string;
  district: string;
  city: string;
  locality: string;
}

export interface UserProfile {
  id: string;
  _id: string;
  googleId: string;
  name: string;
  email: string;
  avatar?: string;
  postsCountYear: number;
  upvotesCountYear: number;
  lastResetYear: number;
  postsLeft: number;
  upvotesLeft: number;
  createdAt?: string;
}

export interface IssueUserSnippet {
  _id: string;
  name: string;
  email: string;
  avatar?: string;
}

export interface Issue {
  _id: string;
  userId: IssueUserSnippet;
  photoUrl?: string;
  description: string;
  severity: SeverityType;
  location: LocationData;
  upvotes: number;
  upvotedBy: string[];
  createdAt: string;
  updatedAt: string;
}

export interface LocationFilters {
  country: string;
  state: string;
  district: string;
  city: string;
  locality: string;
}

export interface UserQuotaUpdate {
  postsCountYear: number;
  upvotesCountYear: number;
  postsLeft: number;
  upvotesLeft: number;
}
