import { directCloudUpload } from './cloudUpload';
import axios from 'axios';
import { DuplicateCheckResponse, Issue, PublicIssueEvent, LocationFilters, UserProfile, UserQuotaUpdate } from '../types';

export const API_BASE = import.meta.env.VITE_API_BASE_URL?.replace(/\/$/, '') || '/api';

const api = axios.create({
  baseURL: API_BASE,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Attach JWT bearer token from localStorage
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('civic_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export const authAPI = {
  register: async (name: string, email: string, password: string) => {
    const res = await api.post<{ token: string; user: UserProfile }>('/auth/register', {
      name,
      email,
      password,
    });
    return res.data;
  },
  loginWithEmailPassword: async (email: string, password: string) => {
    const res = await api.post<{ token: string; user: UserProfile }>('/auth/login', {
      email,
      password,
    });
    return res.data;
  },
  loginWithGoogle: async (credential: string) => {
    const res = await api.post<{ token: string; user: UserProfile }>('/auth/google', {
      credential,
    });
    return res.data;
  },
  getMe: async () => {
    const res = await api.get<{ user: UserProfile }>('/auth/me');
    return res.data;
  },
};

export interface ReportSuggestion {
  reference?: string;
  _id: string;
  description: string;
  category: string;
  label: string;
  location: { city?: string; locality?: string };
}

export const issueAPI = {
  searchReports: async (q: string, signal: AbortSignal) => (await api.get<ReportSuggestion[]>('/issues/search', { params: { q }, signal, timeout: 10000 })).data,
  getEvents: async (issueId: string, signal?: AbortSignal) => (await api.get<PublicIssueEvent[]>(`/issues/${encodeURIComponent(issueId)}/events`, { signal })).data,
  checkDuplicates: async (data: { category: string; label: string; description: string; location: { latitude: number; longitude: number } }) => {
    const res = await api.post<DuplicateCheckResponse>('/issues/check-duplicates', data, { timeout: 130000 });
    return res.data;
  },
  getIssues: async (filters?: Partial<LocationFilters>, sortBy: 'upvotes' | 'newest' = 'upvotes', query = '') => {
    const params = new URLSearchParams();
    if (filters?.country) params.append('country', filters.country);
    if (filters?.state) params.append('state', filters.state);
    if (filters?.district) params.append('district', filters.district);
    if (filters?.city) params.append('city', filters.city);
    if (filters?.locality) params.append('locality', filters.locality);
    params.append('sortBy', sortBy);
    if (query.trim()) params.append('q', query.trim());

    const res = await api.get<Issue[]>(`/issues?${params.toString()}`);
    return res.data;
  },
  getIssueById: async (issueId: string) => {
    const res = await api.get<Issue>(`/issues/${issueId}`);
    return res.data;
  },
  createIssue: async (data: {
    photoUrl?: string;
    category: string;
    label: string;
    description: string;
    severity: string;
    location: any;
  }) => {
    const res = await api.post<{ message: string; issue: Issue; userQuota: UserQuotaUpdate }>(
      '/issues',
      data
    );
    return res.data;
  },
  upvoteIssue: async (issueId: string) => {
    const res = await api.post<{ message: string; issue: Issue; userQuota: UserQuotaUpdate }>(
      `/issues/${issueId}/upvote`
    );
    return res.data;
  },
  getLocationTree: async () => {
    const res = await api.get<Record<string, Record<string, Record<string, Record<string, string[]>>>>>(
      '/issues/locations'
    );
    return res.data;
  },
};

export const uploadAPI = {
  uploadImage: async (file: File): Promise<{ imageUrl: string }> => {
    const imageUrl = await directCloudUpload(file, `${API_BASE}/upload/sign`, 10 * 1024 * 1024);
    if (imageUrl) return { imageUrl };
    const formData = new FormData();
    formData.append('image', file);

    const token = localStorage.getItem('civic_token');
    const res = await axios.post<{ message: string; imageUrl: string; filename: string }>(
      `${API_BASE}/upload`,
      formData,
      {
        headers: {
          'Content-Type': 'multipart/form-data',
          Authorization: token ? `Bearer ${token}` : '',
        },
      }
    );
    return { imageUrl: res.data.imageUrl };
  },
};
