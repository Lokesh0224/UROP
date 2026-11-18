import { IssueApiError } from './issueQuery.js';

const fields = ['reference', 'description', 'category', 'label', 'location.country', 'location.state', 'location.district', 'location.city', 'location.locality'];

export function reportSearchQuery(value: unknown): { query: string; filter: Record<string, unknown> } {
  if (value === undefined) return { query: '', filter: {} };
  if (typeof value !== 'string' || value.length > 100) throw new IssueApiError(400, 'Search must be at most 100 characters.');
  const query = value.trim();
  if (!query) return { query, filter: {} };
  const reference = /^AP[\s-]?(\d{4,})$/i.exec(query);
  if (reference) return { query, filter: { isSample: { $ne: true }, reference: `AP-${reference[1]}` } };
  const tokens = [...new Set(query.split(/\s+/))];
  return {
    query,
    filter: {
      isSample: { $ne: true },
      $and: tokens.map(token => {
        const literal = token.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        return { $or: fields.map(field => ({ [field]: { $regex: literal, $options: 'i' } })) };
      }),
    },
  };
}
