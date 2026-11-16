import React from 'react';
import { CheckCircle2, MessageSquare, ArrowRight, Circle } from 'lucide-react';
import { IssueEvent } from '../../types';
import { resolveImageUrl } from '../../utils/image';

export const IssueTimeline: React.FC<{ events: IssueEvent[] }> = ({ events }) => <section aria-labelledby="timeline-heading">
  <h2 id="timeline-heading" className="text-xl font-semibold">Issue history</h2>
  {events.length === 0 ? <p className="mt-4 text-sm text-[#6B6B65]">No history has been recorded for this report yet.</p> : <ol className="mt-5 space-y-6">{events.map((event, index) => {
    const Icon = event.type === 'official_comment' ? MessageSquare : event.type === 'resolution' ? CheckCircle2 : Circle;
    return <li key={`${event.createdAt}-${index}`} className="flex gap-3"><span className="mt-0.5 rounded-full bg-[#E9EFE9] p-2 self-start text-[#3F654C]"><Icon aria-hidden="true" className="w-4 h-4" /></span><div className="min-w-0 flex-1 pb-6 border-b border-[#E6D8C3]">
      <div className="text-sm font-semibold">{event.type === 'created' ? 'Report submitted' : event.type === 'official_comment' ? 'Official comment' : event.type === 'resolution' ? 'Issue resolved' : 'Status changed'}</div>
      {(event.fromStatus || event.toStatus) && <p className="mt-1 flex flex-wrap items-center gap-2 text-sm text-[#3F654C]">{event.fromStatus}{event.fromStatus && event.toStatus && <ArrowRight aria-label="to" className="w-3 h-3" />}{event.toStatus}</p>}
      <p className="mt-1 text-xs text-[#6B6B65]">{event.actorId?.name ?? (event.actorRole === 'government' ? 'Government official' : 'Citizen')} · {event.actorRole} · <time dateTime={event.createdAt}>{new Date(event.createdAt).toLocaleString()}</time></p>
      {event.message && <p className="mt-3 text-sm leading-relaxed whitespace-pre-wrap break-words">{event.message}</p>}
      {event.evidenceUrl && <a href={resolveImageUrl(event.evidenceUrl)} target="_blank" rel="noreferrer" className="inline-block mt-3"><img src={resolveImageUrl(event.evidenceUrl)} alt="Resolution evidence" className="max-h-64 rounded-lg object-contain" loading="lazy" /></a>}
    </div></li>;
  })}</ol>}
</section>;
