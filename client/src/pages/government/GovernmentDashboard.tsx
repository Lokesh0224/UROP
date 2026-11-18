import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ChevronLeft, ChevronRight, Loader2, Search } from 'lucide-react';
import { GovernmentIssueList, ISSUE_CATEGORIES, ISSUE_STATUSES } from '../../types';
import { governmentAPI, governmentError } from '../../services/governmentApi';
import { defaultGovernmentFilters, filtersFromQuery, filtersToQuery, GovernmentFilters, validGovernmentSearch } from '../../utils/governmentFilters';
import { StatusBadge } from '../../components/StatusBadge';

const field = 'w-full min-h-11 border border-[#C2A68C] rounded-lg bg-white px-3 text-sm focus:outline-[#3F654C]';
export const GovernmentDashboard: React.FC = () => {
  const navigate = useNavigate();
  const referenceLookup = useRef<AbortController | null>(null);
  const [openingReport, setOpeningReport] = useState(false);
  useEffect(() => () => referenceLookup.current?.abort(), []);
  const [params, setParams] = useSearchParams(); const key = params.toString();
  const filters = useMemo(() => ({ ...filtersFromQuery(new URLSearchParams(key)), state: '', city: '' }), [key]);
  const [search, setSearch] = useState(filters.q), [data, setData] = useState<GovernmentIssueList | null>(null);
  const [loading, setLoading] = useState(true), [error, setError] = useState(''), [retry, setRetry] = useState(0);
  const errorRef = useRef<HTMLDivElement>(null);
  useEffect(() => { if (error) errorRef.current?.focus(); }, [error]);
  useEffect(() => { setSearch(filters.q); }, [filters.q]);
  useEffect(() => {
    if (search === filters.q || !validGovernmentSearch(search)) return;
    const timer = window.setTimeout(() => setParams(current => filtersToQuery({ ...filtersFromQuery(current), state: '', city: '', q: search.trim(), page: 1 }), { replace: true }), 350);
    return () => window.clearTimeout(timer);
  }, [search, filters.q, setParams]);
  useEffect(() => {
    const controller = new AbortController();
    setLoading(true); setError('');
    governmentAPI.getIssues(filters, controller.signal).then(result => {
      if (controller.signal.aborted) return;
      const lastPage = Math.max(1, result.totalPages);
      if (filters.page > lastPage) { setParams(filtersToQuery({ ...filters, page: lastPage }), { replace: true }); return; }
      setData(result);
    }).catch(err => { if (!controller.signal.aborted) setError(governmentError(err)); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [filters, retry, setParams]);
  const update = (patch: Partial<GovernmentFilters>, replace = false) => setParams(filtersToQuery({ ...filters, ...patch, page: patch.page ?? 1 }), { replace });
  const submitSearch = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!validGovernmentSearch(search)) return;
    const match = /^AP[\s-]?(\d{4,})$/i.exec(search.trim());
    if (!match) { update({ q: search.trim() }); return; }
    referenceLookup.current?.abort();
    const controller = new AbortController(); referenceLookup.current = controller;
    setOpeningReport(true); setError('');
    const reference = `AP-${match[1]}`;
    try {
      const result = await governmentAPI.getIssues({ ...defaultGovernmentFilters, q: reference }, controller.signal);
      if (controller.signal.aborted) return;
      const issue = result.issues.find(item => item.reference === reference);
      if (issue) navigate(`/government/issues/${encodeURIComponent(issue._id)}`);
      else { update({ ...defaultGovernmentFilters, q: reference }); setError('Report not found.'); }
    } catch (err) { if (!controller.signal.aborted) setError(governmentError(err)); }
    finally { if (!controller.signal.aborted) setOpeningReport(false); }
  };
  const hasFilters = ['status', 'category', 'severity', 'q'].some(name => Boolean(filters[name as keyof GovernmentFilters]));
  return <div className="space-y-6">
    <h1 className="text-2xl sm:text-3xl font-semibold">Reports</h1>
    <section aria-label="Filter reports" className="bg-white border border-[#E6D8C3] rounded-xl p-4 sm:p-5">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div><label className="block text-sm font-semibold mb-2" htmlFor="filter-status">Status</label><select id="filter-status" className={field} value={filters.status} onChange={e => update({ status: e.target.value as GovernmentFilters['status'] })}><option value="">All statuses</option>{ISSUE_STATUSES.map(status => <option key={status}>{status}</option>)}</select></div>
        <div className="min-w-0"><label className="block text-sm font-semibold mb-2" htmlFor="filter-category">Category</label><select id="filter-category" className={field} value={filters.category} onChange={e => update({ category: e.target.value })}><option value="">All categories</option>{Object.keys(ISSUE_CATEGORIES).map(category => <option key={category}>{category}</option>)}</select></div>
        <div><label className="block text-sm font-semibold mb-2" htmlFor="filter-severity">Severity</label><select id="filter-severity" className={field} value={filters.severity} onChange={e => update({ severity: e.target.value as GovernmentFilters['severity'] })}><option value="">All severities</option>{['Low', 'Medium', 'High'].map(severity => <option key={severity}>{severity}</option>)}</select></div>
        <div><label className="block text-sm font-semibold mb-2" htmlFor="filter-sort">Sort</label><select id="filter-sort" className={field} value={filters.sort} onChange={e => update({ sort: e.target.value as GovernmentFilters['sort'] })}><option value="newest">Newest first</option><option value="oldest">Oldest first</option><option value="upvotes">Most supported</option></select></div>
      </div>
      <form onSubmit={submitSearch} className="mt-4 flex flex-wrap items-start gap-3" role="search">
        <div className="flex-1 min-w-48">
          <label htmlFor="filter-search" className="sr-only">Search reports or AP number</label>
          <div className="relative"><Search aria-hidden="true" className="w-4 h-4 absolute left-3 top-3.5 text-[#6B6B65]" /><input id="filter-search" className={`${field} pl-9`} maxLength={100} value={search} onChange={e => { referenceLookup.current?.abort(); setOpeningReport(false); setSearch(e.target.value); }} aria-invalid={!validGovernmentSearch(search)} aria-describedby={!validGovernmentSearch(search) ? 'search-help' : undefined} placeholder="Search reports or AP number…" /></div>
          {!validGovernmentSearch(search) && <p id="search-help" className="mt-1.5 text-xs text-red-800" role="alert">Search is too long.</p>}
        </div>
        <button type="submit" disabled={openingReport || !validGovernmentSearch(search)} className="min-h-11 rounded-lg border border-[#C2A68C] px-4 text-sm font-medium text-[#3F654C] disabled:opacity-50">{openingReport ? 'Opening…' : 'Search'}</button>
        {hasFilters && <button type="button" className="min-h-11 px-3 text-sm text-[#3F654C] underline underline-offset-4" onClick={() => { referenceLookup.current?.abort(); setOpeningReport(false); setSearch(''); setParams(filtersToQuery(defaultGovernmentFilters)); }}>Clear</button>}
      </form>
    </section>
    {error && <div ref={errorRef} role="alert" tabIndex={-1} className="bg-red-50 text-red-800 rounded-lg p-4 text-sm">{error} <button className="underline ml-2 min-h-11" onClick={() => setRetry(v => v + 1)}>Retry</button></div>}
    <section aria-label="Reports" aria-busy={loading} className="bg-white border border-[#E6D8C3] rounded-xl overflow-hidden">
      <div className="px-5 py-4 border-b border-[#E6D8C3] text-sm text-[#6B6B65]" role="status">{loading ? 'Loading reports…' : data ? `${data.total.toLocaleString()} ${data.total === 1 ? 'report' : 'reports'}` : 'Reports unavailable'}</div>
      {loading ? <div className="p-12 flex items-center justify-center gap-3 text-[#6B6B65]"><Loader2 aria-hidden="true" className="w-5 h-5 animate-spin" />Loading reports</div> : !error && data?.issues.length === 0 ? <div className="py-14 px-6 text-center"><h2 className="text-lg font-semibold">No reports found</h2><p className="mt-2 text-sm text-[#6B6B65]">{hasFilters ? 'Try clearing a filter or using a different search.' : 'Citizen reports will appear here when submitted.'}</p></div> : !error && <div className="overflow-x-auto"><table className="w-full text-sm text-left"><caption className="sr-only">Citizen issue reports</caption><thead className="text-[#6B6B65] bg-[#F5F5F0]"><tr>{['Report ID', 'Report', 'Status', 'Location', 'Reporter', 'Support', 'Created'].map(label => <th key={label} scope="col" className="px-5 py-3 font-semibold">{label}</th>)}</tr></thead><tbody className="divide-y divide-[#E6D8C3]">{data?.issues.map(issue => <tr key={issue._id} className="hover:bg-[#F5F5F0]/70 align-top"><td className="px-5 py-4 whitespace-nowrap tabular-nums"><Link to={`/government/issues/${issue._id}`} className="font-semibold text-[#3F654C] hover:underline underline-offset-4">{issue.reference || '—'}</Link></td><td className="px-5 py-4 min-w-64 max-w-sm"><p className="text-xs text-[#6B6B65] mb-1">{issue.severity} · {issue.category}</p><Link className="font-semibold text-[#3F654C] underline-offset-4 hover:underline line-clamp-2" to={`/government/issues/${issue._id}`}>{issue.description}</Link><p className="text-xs text-[#6B6B65] mt-1">{issue.label}</p></td><td className="px-5 py-4"><StatusBadge status={issue.status} /></td><td className="px-5 py-4 min-w-36">{[issue.location.locality, issue.location.city, issue.location.state].filter(Boolean).join(', ')}</td><td className="px-5 py-4">{issue.userId?.name ?? 'Citizen'}</td><td className="px-5 py-4 tabular-nums">{issue.upvotes}</td><td className="px-5 py-4 whitespace-nowrap"><time dateTime={issue.createdAt}>{new Date(issue.createdAt).toLocaleDateString()}</time></td></tr>)}</tbody></table></div>}
      {!loading && !error && data && data.totalPages > 1 && <nav aria-label="Report pagination" className="p-4 flex flex-wrap justify-between items-center gap-3 border-t border-[#E6D8C3]"><p className="text-sm text-[#6B6B65] tabular-nums">Page {data.page} of {data.totalPages}</p><div className="flex gap-2"><button disabled={data.page <= 1} onClick={() => update({ page: data.page - 1 })} className="min-h-11 px-3 flex items-center gap-1 rounded-lg border border-[#C2A68C] disabled:opacity-40"><ChevronLeft aria-hidden="true" className="w-4 h-4" />Previous</button><button disabled={data.page >= data.totalPages} onClick={() => update({ page: data.page + 1 })} className="min-h-11 px-3 flex items-center gap-1 rounded-lg border border-[#C2A68C] disabled:opacity-40">Next<ChevronRight aria-hidden="true" className="w-4 h-4" /></button></div></nav>}
    </section>
  </div>;
};
