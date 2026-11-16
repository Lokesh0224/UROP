import { GovernmentSeverity, ISSUE_CATEGORIES, ISSUE_STATUSES, IssueStatus } from '../types';

export interface GovernmentFilters {
  status: IssueStatus | ''; category: string; severity: GovernmentSeverity | '';
  state: string; city: string; q: string; sort: 'newest' | 'oldest' | 'upvotes'; page: number; limit: number;
}
export const defaultGovernmentFilters: GovernmentFilters = {
  status: '', category: '', severity: '', state: '', city: '', q: '', sort: 'newest', page: 1, limit: 20,
};
export const escapedSearchLength = (q: string) => q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').length;
export const validGovernmentSearch = (q: string) => escapedSearchLength(q.trim()) <= 100;
const integer = (raw: string | null, fallback: number, max: number) => raw && /^\d+$/.test(raw) && Number.isSafeInteger(Number(raw)) && Number(raw) >= 1 ? Math.min(Number(raw), max) : fallback;
export function filtersFromQuery(params: URLSearchParams): GovernmentFilters {
  const read = (key: string) => params.get(key)?.trim() ?? '';
  const status = read('status'), severity = read('severity'), category = read('category'), q = read('q'), sort = read('sort');
  return {
    status: ISSUE_STATUSES.includes(status as IssueStatus) ? status as IssueStatus : '',
    severity: ['Low', 'Medium', 'High'].includes(severity) ? severity as GovernmentSeverity : '',
    category: Object.prototype.hasOwnProperty.call(ISSUE_CATEGORIES, category) ? category : '',
    state: read('state'), city: read('city'), q: validGovernmentSearch(q) ? q : '',
    sort: ['newest', 'oldest', 'upvotes'].includes(sort) ? sort as GovernmentFilters['sort'] : 'newest',
    page: integer(params.get('page'), 1, 1_000_000), limit: integer(params.get('limit'), 20, 50),
  };
}
export function filtersToQuery(filters: GovernmentFilters): URLSearchParams {
  const params = new URLSearchParams();
  for (const key of ['status', 'category', 'severity', 'state', 'city', 'q'] as const) if (filters[key].trim()) params.set(key, filters[key].trim());
  params.set('sort', filters.sort); params.set('page', String(filters.page)); params.set('limit', String(filters.limit));
  return params;
}
