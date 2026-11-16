import { describe, expect, it } from 'vitest';
import { defaultGovernmentFilters, escapedSearchLength, filtersFromQuery, filtersToQuery, validGovernmentSearch } from './governmentFilters';
import { ISSUE_CATEGORIES } from '../types';

describe('government filter URLs', () => {
  it('defaults missing values safely', () => expect(filtersFromQuery(new URLSearchParams())).toEqual(defaultGovernmentFilters));
  it('round-trips a complete filter state', () => {
    const state = { ...defaultGovernmentFilters, category: Object.keys(ISSUE_CATEGORIES)[0], status: 'In Progress' as const, severity: 'High' as const, state: 'Tamil Nadu', city: 'Chennai', q: 'road', sort: 'oldest' as const, page: 3, limit: 50 };
    expect(filtersFromQuery(filtersToQuery(state))).toEqual(state);
  });
  it.each(['page=-1', 'page=0', 'page=1.5', 'page=NaN', 'page=9007199254740992', 'limit=0', 'limit=-2'])('falls back for %s', query => {
    expect(filtersFromQuery(new URLSearchParams(query))).toEqual(defaultGovernmentFilters);
  });
  it('clamps limits and extreme valid page numbers', () => {
    expect(filtersFromQuery(new URLSearchParams('limit=999&page=999999999'))).toMatchObject({ limit: 50, page: 1_000_000 });
  });
  it('rejects unsupported statuses, categories, sorts, and Critical severity', () => {
    expect(filtersFromQuery(new URLSearchParams('status=Bad&category=Other&severity=Critical&sort=Bad'))).toEqual(defaultGovernmentFilters);
  });
  it('bounds search by its escaped length', () => {
    expect(escapedSearchLength('.*')).toBe(4);
    expect(validGovernmentSearch('.'.repeat(50))).toBe(true); expect(validGovernmentSearch('.'.repeat(51))).toBe(false);
    expect(validGovernmentSearch('x'.repeat(100))).toBe(true); expect(validGovernmentSearch('x'.repeat(101))).toBe(false);
    expect(filtersFromQuery(new URLSearchParams({ q: '.'.repeat(51) })).q).toBe('');
  });
  it('trims free-text filters and omits empty ones', () => {
    expect(filtersFromQuery(new URLSearchParams('state=%20Tamil%20Nadu%20&city=%20Chennai%20'))).toMatchObject({ state: 'Tamil Nadu', city: 'Chennai' });
    expect(filtersToQuery(defaultGovernmentFilters).has('status')).toBe(false);
  });
});
