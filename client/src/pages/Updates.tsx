import React, { useEffect, useRef, useState } from 'react';
import { Bell, Loader2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Issue } from '../types';
import { issueAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { StatusBadge } from '../components/StatusBadge';
import { citizenUpdates, updateDate } from '../utils/citizenUpdates';

export const Updates: React.FC = () => {
  const { user } = useAuth();
  const [issues, setIssues] = useState<Issue[]>([]), [loading, setLoading] = useState(true), [error, setError] = useState(false), [retry, setRetry] = useState(0);
  const errorRef = useRef<HTMLParagraphElement>(null);
  useEffect(() => { if (error) errorRef.current?.focus(); }, [error]);
  useEffect(() => {
    let active = true; setLoading(true); setError(false);
    issueAPI.getIssues().then(result => { if (active) setIssues(result); }).catch(() => { if (active) setError(true); }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [user?.id, user?._id, retry]);
  const updates = citizenUpdates(issues, [user?.id, user?._id]);
  return <div className="max-w-4xl mx-auto p-4 sm:p-6 space-y-6">
    <div><h1 className="text-2xl font-bold text-[#2D2D2D] flex items-center gap-2"><Bell aria-hidden="true" className="w-6 h-6 text-[#5D866C]" />Report updates</h1><p className="mt-2 text-sm text-[#6B6B65]">Recorded government progress on reports you submitted.</p></div>
    {loading ? <p role="status" className="py-8 flex items-center gap-3 text-[#6B6B65]"><Loader2 aria-hidden="true" className="w-5 h-5 animate-spin" />Loading your report updates…</p> : error ? <p ref={errorRef} tabIndex={-1} role="alert" className="p-4 bg-red-50 text-red-800 rounded-lg text-sm">Your report updates could not be loaded. <button className="underline min-h-11 px-2" onClick={() => setRetry(value => value + 1)}>Retry</button></p> : updates.length === 0 ? <div className="p-6 rounded-xl border border-[#E6D8C3] bg-white space-y-3"><h2 className="text-lg font-semibold text-[#2D2D2D]">No government updates yet</h2><p className="text-sm text-[#4B4B45]">Updates appear here once the government acts on your reports. Your submitted reports are available in My Issues.</p><Link to="/my-issues" className="inline-flex items-center min-h-11 text-[#3F654C] font-semibold underline">View my reports</Link></div> : <ul className="space-y-4">{updates.map(issue => <li key={issue._id} className="p-5 rounded-xl border border-[#E6D8C3] bg-white space-y-3"><div className="flex flex-wrap justify-between items-center gap-3"><StatusBadge status={issue.status} /><time dateTime={updateDate(issue)} className="text-xs text-[#6B6B65]">{new Date(updateDate(issue)).toLocaleString()}</time></div><h2 className="text-base font-semibold text-[#2D2D2D] line-clamp-2"><Link className="text-[#3F654C] hover:underline" to={`/issue/${issue._id}`}>{issue.description}</Link></h2>{issue.status === 'Resolved' && issue.resolution?.remarks && <p className="text-sm text-[#4B4B45] whitespace-pre-wrap break-words line-clamp-3">{issue.resolution.remarks}</p>}<Link to={`/issue/${issue._id}`} className="inline-flex items-center min-h-11 text-sm font-semibold text-[#3F654C] underline underline-offset-4">View full timeline</Link></li>)}</ul>}
  </div>;
};
