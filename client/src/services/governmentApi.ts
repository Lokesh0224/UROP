import { directCloudUpload } from './cloudUpload';
import axios from 'axios';
import { API_BASE } from './api';
import { GovernmentIssueDetail, GovernmentIssueList, IssueStatus, UserProfile } from '../types';
import { filtersToQuery, GovernmentFilters } from '../utils/governmentFilters';
import { governmentLoginUrl } from '../utils/authNavigation';

export const GOVERNMENT_SESSION_EXPIRED = 'civic:government-session-expired';
export const governmentHttp = axios.create({ baseURL: API_BASE });
governmentHttp.interceptors.request.use(config => {
  const token = localStorage.getItem('civic_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});
governmentHttp.interceptors.response.use(response => response, error => {
  // Credential failures belong in the login form; only protected requests expire a session.
  if (error.response?.status === 401 && error.config?.url !== '/government/auth/login') {
    const current = localStorage.getItem('civic_token');
    if (!current || error.config?.headers?.Authorization === `Bearer ${current}`) {
      localStorage.removeItem('civic_token');
      window.dispatchEvent(new Event(GOVERNMENT_SESSION_EXPIRED));
      if (window.location.pathname !== '/government/login') window.location.assign(governmentLoginUrl(window.location.pathname + window.location.search));
    }
  }
  return Promise.reject(error);
});
export const governmentAPI = {
  login: async (email: string, password: string) => (await governmentHttp.post<{ token: string; user: UserProfile }>('/government/auth/login', { email, password })).data,
  getIssues: async (filters: GovernmentFilters, signal?: AbortSignal) => (await governmentHttp.get<GovernmentIssueList>(`/government/issues?${filtersToQuery(filters)}`, { signal })).data,
  getIssue: async (id: string, signal?: AbortSignal) => (await governmentHttp.get<GovernmentIssueDetail>(`/government/issues/${encodeURIComponent(id)}`, { signal })).data,
  changeStatus: async (id: string, status: IssueStatus, message?: string) => (await governmentHttp.patch(`/government/issues/${encodeURIComponent(id)}/status`, { status, message })).data,
  comment: async (id: string, message: string) => (await governmentHttp.post(`/government/issues/${encodeURIComponent(id)}/comments`, { message })).data,
  resolve: async (id: string, remarks: string, evidenceUrl?: string) => (await governmentHttp.post(`/government/issues/${encodeURIComponent(id)}/resolve`, { remarks, evidenceUrl })).data,
  uploadEvidence: async (file: File) => {
    const url = await directCloudUpload(file, `${API_BASE}/government/uploads/evidence/sign`, 5 * 1024 * 1024);
    if (url) return { url };
    const body = new FormData(); body.append('image', file);
    return (await governmentHttp.post<{ url: string }>('/government/uploads/evidence', body)).data;
  },
};
export function governmentError(error: unknown): string {
  if (axios.isAxiosError(error)) {
    if (error.response?.status === 403) return 'This account does not have permission to use the government portal.';
    if (typeof error.response?.data?.message === 'string') return error.response.data.message;
  }
  return 'The request could not be completed. Please try again.';
}
