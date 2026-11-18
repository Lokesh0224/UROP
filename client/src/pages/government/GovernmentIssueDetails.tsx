import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Loader2, MapPin, ThumbsUp } from 'lucide-react';
import { GovernmentIssueDetail } from '../../types';
import { governmentAPI, governmentError } from '../../services/governmentApi';
import { resolveImageUrl } from '../../utils/image';
import { StatusBadge } from '../../components/StatusBadge';
import { IssueTimeline } from '../../components/government/IssueTimeline';
import { IssueActions } from '../../components/government/IssueActions';

export const GovernmentIssueDetails: React.FC = () => {
  const { id = '' } = useParams();
  const [data, setData] = useState<GovernmentIssueDetail | null>(null), [loading, setLoading] = useState(true), [error, setError] = useState('');
  const errorRef = useRef<HTMLDivElement>(null), activeId = useRef(id); activeId.current = id;
  useEffect(() => { if (error) errorRef.current?.focus(); }, [error]);
  const refresh = useCallback(async () => {
    try {
      const result = await governmentAPI.getIssue(id);
      if (activeId.current === id) { setData(result); setError(''); }
    } catch (err) { if (activeId.current === id) setError(governmentError(err)); throw err; }
  }, [id]);
  useEffect(() => {
    const controller = new AbortController(); setLoading(true); setData(null); setError('');
    governmentAPI.getIssue(id, controller.signal).then(result => { if (!controller.signal.aborted) setData(result); })
      .catch(err => { if (!controller.signal.aborted) setError(governmentError(err)); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [id]);
  const issue = data?.issue;
  return <div className="space-y-6">
    <Link to="/government/dashboard" className="inline-flex items-center gap-2 min-h-11 text-sm text-[#3F654C] hover:underline"><ArrowLeft aria-hidden="true" className="w-4 h-4" />All reports</Link>
    {error && <div ref={errorRef} role="alert" tabIndex={-1} className="bg-red-50 text-red-800 p-4 rounded-lg text-sm">{error}<button className="underline ml-3 min-h-11" onClick={() => void refresh().catch(() => {})}>Retry</button></div>}
    {loading && <p role="status" className="flex items-center gap-3 py-12 text-[#6B6B65]"><Loader2 aria-hidden="true" className="w-5 h-5 animate-spin" />Loading report…</p>}
    {!loading && issue && <><header><div className="flex flex-wrap items-center gap-3"><h1 className="text-2xl sm:text-3xl font-semibold">{issue.reference || 'Report details'}</h1><StatusBadge status={issue.status} /></div><p className="mt-2 text-sm text-[#6B6B65]">Reported by {issue.userId?.name ?? 'Citizen'} · <time dateTime={issue.createdAt}>{new Date(issue.createdAt).toLocaleString()}</time></p></header>
      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_22rem] gap-6 items-start"><div className="min-w-0 space-y-8">
        <section className="bg-white border border-[#E6D8C3] rounded-xl overflow-hidden" aria-label="Issue report">
          {issue.photoUrl && <a href={resolveImageUrl(issue.photoUrl)} target="_blank" rel="noreferrer"><img src={resolveImageUrl(issue.photoUrl)} alt="Citizen report photograph" className="w-full max-h-96 object-contain bg-[#E9E7E0]" /></a>}
          <div className="p-5 sm:p-6 space-y-5"><div className="flex flex-wrap gap-2 text-xs"><span className="font-semibold px-2 py-1 rounded bg-[#F5F5F0]">{issue.severity} severity</span><span className="px-2 py-1 rounded bg-[#E9EFE9] text-[#3F654C]">{issue.category}</span></div><p className="text-sm text-[#6B6B65]">{issue.label}</p><p className="text-base leading-relaxed whitespace-pre-wrap break-words">{issue.description}</p>
            <div className="border-t border-[#E6D8C3] pt-4 space-y-2 text-sm"><p className="flex gap-2"><MapPin aria-hidden="true" className="w-4 h-4 mt-0.5 shrink-0 text-[#3F654C]" /><span>{[issue.location.locality, issue.location.city, issue.location.district, issue.location.state, issue.location.country].filter(Boolean).join(', ')}</span></p><p className="text-xs text-[#6B6B65] pl-6 tabular-nums">Coordinates: {issue.location.latitude}, {issue.location.longitude}</p><p className="flex items-center gap-2 pt-2"><ThumbsUp aria-hidden="true" className="w-4 h-4 text-[#3F654C]" />{issue.upvotes} citizen {issue.upvotes === 1 ? 'upvote' : 'upvotes'}</p></div>
          </div>
        </section>
        {issue.resolution && <section className="p-5 rounded-xl bg-green-50 text-green-950" aria-labelledby="resolution-heading"><h2 id="resolution-heading" className="text-lg font-semibold">Resolution</h2>{issue.resolution.remarks && <p className="mt-3 text-sm whitespace-pre-wrap break-words leading-relaxed">{issue.resolution.remarks}</p>}{issue.resolution.resolvedAt && <p className="mt-2 text-xs"><time dateTime={issue.resolution.resolvedAt}>{new Date(issue.resolution.resolvedAt).toLocaleString()}</time></p>}{issue.resolution.evidenceUrl && <a href={resolveImageUrl(issue.resolution.evidenceUrl)} target="_blank" rel="noreferrer"><img src={resolveImageUrl(issue.resolution.evidenceUrl)} alt="Resolution evidence" className="mt-4 max-h-72 rounded-lg object-contain" /></a>}</section>}
        <IssueTimeline events={data.events} />
      </div><IssueActions key={id} issue={issue} onRefresh={refresh} /></div>
    </>}
  </div>;
};
