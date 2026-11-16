import React, { useEffect, useState } from 'react';
import { Clock, MessageSquare } from 'lucide-react';
import { PublicIssueEvent } from '../types';
import { issueAPI } from '../services/api';
import { publicEventLabel } from '../utils/publicEventLabels';
import { resolveImageUrl } from '../utils/image';

export const CitizenTimelineEntries: React.FC<{ events: readonly PublicIssueEvent[] }> = ({ events }) => {
  if (events.length === 0) return null;
  const ordered = [...events].sort((a, b) => Date.parse(a.createdAt) - Date.parse(b.createdAt));
  return <section aria-labelledby="citizen-history-heading" className="space-y-4"><h2 id="citizen-history-heading" className="text-lg font-semibold text-[#2D2D2D]">Report history</h2><ol className="space-y-4">{ordered.map((event, index) => {
    const official = event.actorRole === 'government';
    const Icon = official ? MessageSquare : Clock;
    // Deliberately render only public fields, even if an unexpected payload contains identities.
    return <li key={`${event.createdAt}-${index}`} className={`rounded-xl p-4 ${official ? 'bg-[#E9EFE9] text-[#2C4834]' : 'bg-[#F5F5F0] text-[#2D2D2D]'}`}><div className="flex gap-3"><Icon aria-hidden="true" className="w-4 h-4 shrink-0 mt-1" /><div className="min-w-0"><p className="text-xs font-semibold mb-1">{official ? 'Official government update' : 'Citizen report'}</p><h3 className="text-sm font-semibold">{publicEventLabel(event)}</h3><time dateTime={event.createdAt} className="block mt-1 text-xs">{new Date(event.createdAt).toLocaleString()}</time>{event.message && <p className="mt-3 text-sm leading-relaxed whitespace-pre-wrap break-words">{event.message}</p>}{event.evidenceUrl && <a href={resolveImageUrl(event.evidenceUrl)} target="_blank" rel="noreferrer" className="inline-block mt-3"><img src={resolveImageUrl(event.evidenceUrl)} alt="Resolution evidence" className="max-h-64 max-w-full rounded-lg object-contain" loading="lazy" /></a>}</div></div></li>;
  })}</ol></section>;
};
export const CitizenIssueTimeline: React.FC<{ issueId: string }> = ({ issueId }) => {
  const [events, setEvents] = useState<PublicIssueEvent[]>([]), [error, setError] = useState(false), [loading, setLoading] = useState(true), [retry, setRetry] = useState(0);
  useEffect(() => {
    const controller = new AbortController(); setEvents([]); setError(false); setLoading(true);
    issueAPI.getEvents(issueId, controller.signal).then(result => { if (!controller.signal.aborted) setEvents(result); })
      .catch(() => { if (!controller.signal.aborted) setError(true); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [issueId, retry]);
  if (loading) return <p role="status" className="text-sm text-[#6B6B65]">Loading report history…</p>;
  if (error) return <p role="status" className="text-sm text-[#6B6B65]">Report history could not be loaded. The rest of this report is still available. <button className="min-h-11 px-2 underline text-[#3F654C]" onClick={() => setRetry(value => value + 1)}>Retry history</button></p>;
  return <CitizenTimelineEntries events={events} />;
};
