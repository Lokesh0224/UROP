export type SeverityType = 'Low' | 'Medium' | 'High' | 'Critical';

// ─── Two-Tier Issue Category System ──────────────────────────────────────────

export const ISSUE_CATEGORIES = {
  'Infrastructure & Roads': [
    'Potholes / Damaged roads',
    'Broken sidewalks / Pavement hazards',
    'Open manholes / Missing drain covers',
    'Faded road markings / Missing signs',
  ],
  'Sanitation & Waste Management': [
    'Garbage piles / Overflowing bins',
    'Illegal dumping / Debris',
    'Public urination / Lack of toilets',
    'Dead animal removal',
  ],
  'Public Utilities': [
    'Streetlight malfunction (Out / Flickering)',
    'Water leakage / Burst pipes',
    'Sewage overflow / Blocked drains',
    'Dangling or loose electrical wires',
  ],
  'Traffic & Parking': [
    'Illegal or blocked-driveway parking',
    'Abandoned vehicles',
    'Broken traffic signals',
    'Encroached footpaths / Sidewalk vendors blocking paths',
  ],
  'Environment & Public Spaces': [
    'Fallen trees / Dangerous branches',
    'Overgrown weeds / Unmaintained parks',
    'Air or noise pollution (e.g., loud speakers, open burning)',
    'Stray animal menace',
  ],
  'Safety & Vandalism': [
    'Graffiti / Property defacement',
    'Broken public park equipment',
    'Dark/unlit alleyways (safety hazard)',
  ],
} as const;

export type IssueCategoryName = keyof typeof ISSUE_CATEGORIES;

// ─── Location ─────────────────────────────────────────────────────────────────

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
  role?: UserRole;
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
  reference?: string;
  status?: IssueStatus;
  resolution?: IssueResolution;
  hasUpvoted?: boolean;
  isSample?: boolean;
  _id: string;
  userId: IssueUserSnippet;
  photoUrl?: string;
  /** Primary category (main tier) */
  category: string;
  /** Secondary label (sub-tier) */
  label: string;
  description: string;
  severity: SeverityType;
  location: LocationData;
  upvotes: number;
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

export interface DuplicateMatch {
  status?: IssueStatus;
  supportClosed?: boolean;
  id: string;
  description: string;
  category: string;
  label: string;
  locality: string;
  photoUrl: string;
  upvotes: number;
  hasUpvoted: boolean;
  isOwn: boolean;
  distanceMeters: number;
  similarityScore: number;
  tier: 'medium' | 'high';
  createdAt: string;
}

export interface DuplicateCheckResponse {
  tier: 'none' | 'low' | 'medium' | 'high';
  aiStatus: 'not_needed' | 'ok' | 'unavailable';
  candidateCount: number;
  bestScore: number | null;
  matches: DuplicateMatch[];
}

export type UserRole = 'citizen' | 'government';
export const ISSUE_STATUSES = ['Reported', 'Acknowledged', 'In Progress', 'Resolved', 'Closed'] as const;
export type IssueStatus = typeof ISSUE_STATUSES[number];
export interface IssueResolution { remarks?: string; evidenceUrl?: string; resolvedAt?: string }
export interface IssueEvent {
  type: 'created' | 'status_change' | 'official_comment' | 'resolution';
  fromStatus?: IssueStatus;
  toStatus?: IssueStatus;
  message?: string;
  evidenceUrl?: string;
  createdAt: string;
  actorRole: UserRole;
  actorId?: { name: string; role: UserRole } | null;
}
export type GovernmentSeverity = 'Low' | 'Medium' | 'High';
export interface GovernmentIssue extends Omit<Issue, 'userId' | 'severity'> {
  userId: { name: string } | null;
  severity: GovernmentSeverity;
}
export interface GovernmentIssueList {
  issues: GovernmentIssue[]; page: number; limit: number; total: number; totalPages: number;
}
export interface GovernmentIssueDetail { issue: GovernmentIssue; events: IssueEvent[] }

// Public history deliberately has no actor name, ID or populated user object.
export interface PublicIssueEvent {
  type: 'created' | 'status_change' | 'official_comment' | 'resolution';
  fromStatus?: IssueStatus;
  toStatus?: IssueStatus;
  message?: string;
  evidenceUrl?: string;
  createdAt: string;
  actorRole: UserRole;
}
