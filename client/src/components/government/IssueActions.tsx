import React, { useEffect, useRef, useState } from 'react';
import axios from 'axios';
import { Loader2, X } from 'lucide-react';
import { GovernmentIssue, IssueStatus } from '../../types';
import { governmentAPI, governmentError } from '../../services/governmentApi';
import { nextGovernmentStatuses } from '../../utils/governmentTransitions';
import { EvidenceDraft, evidenceFileError, resolveWithEvidence } from '../../utils/governmentEvidence';

const inputClass = 'w-full rounded-lg border border-[#C2A68C] bg-white p-3 text-sm focus:outline-[#3F654C] disabled:bg-[#F5F5F0]';
const buttonClass = 'min-h-11 px-4 py-2 rounded-lg bg-[#3F654C] text-white text-sm font-semibold hover:bg-[#31513C] disabled:opacity-50';
export const IssueActions: React.FC<{ issue: GovernmentIssue; onRefresh: () => Promise<void> }> = ({ issue, onRefresh }) => {
  const current = issue.status ?? 'Reported'; const choices = nextGovernmentStatuses(current);
  const [target, setTarget] = useState<IssueStatus | ''>(choices[0] ?? '');
  const [message, setMessage] = useState(''), [comment, setComment] = useState(''), [remarks, setRemarks] = useState('');
  const [file, setFile] = useState<File | null>(null), [preview, setPreview] = useState(''), [uploadedUrl, setUploadedUrl] = useState('');
  const [busy, setBusy] = useState(false), [error, setError] = useState(''), [success, setSuccess] = useState('');
  const [confirmation, setConfirmation] = useState<IssueStatus | null>(null);
  const confirmRef = useRef<HTMLButtonElement>(null);
  useEffect(() => { if (confirmation) confirmRef.current?.focus(); }, [confirmation]);
  const lock = useRef(false), errorRef = useRef<HTMLDivElement>(null), fileInput = useRef<HTMLInputElement>(null);
  const draft = useRef<EvidenceDraft>({ file: null });
  useEffect(() => { setTarget(nextGovernmentStatuses(current)[0] ?? ''); setConfirmation(null); }, [current]);
  useEffect(() => { if (error) errorRef.current?.focus(); }, [error]);
  useEffect(() => {
    if (!file) { setPreview(''); return; }
    const url = URL.createObjectURL(file); setPreview(url); return () => URL.revokeObjectURL(url);
  }, [file]);
  const clearEvidence = () => { setFile(null); setUploadedUrl(''); draft.current = { file: null }; if (fileInput.current) fileInput.current.value = ''; };
  const run = async (operation: () => Promise<unknown>, done: () => void) => {
    if (lock.current) return; lock.current = true; setBusy(true); setError(''); setSuccess('');
    try {
      await operation(); done(); setSuccess('Your official update was recorded.');
      try { await onRefresh(); } catch { setError('Your update was saved, but the latest report could not be loaded. Refresh before making another update.'); }
    } catch (err) {
      setError(governmentError(err));
      if (axios.isAxiosError(err) && err.response?.status === 409) { try { await onRefresh(); } catch { /* Preserve the conflict message. */ } }
    } finally { lock.current = false; setBusy(false); }
  };
  const changeStatus = (next: IssueStatus) => run(() => governmentAPI.changeStatus(issue._id, next, message.trim() || undefined), () => { setMessage(''); setConfirmation(null); });
  const submitStatus = (event: React.FormEvent) => {
    event.preventDefault(); if (!target || busy) return;
    if (target === 'Closed' || (current === 'Resolved' && target === 'In Progress')) { setConfirmation(target); return; }
    void changeStatus(target);
  };
  const submitResolution = (event: React.FormEvent) => {
    event.preventDefault(); if (remarks.trim().length < 10 || busy) return;
    void run(async () => {
      try { await resolveWithEvidence(draft.current, governmentAPI.uploadEvidence, url => governmentAPI.resolve(issue._id, remarks.trim(), url)); }
      finally { setUploadedUrl(draft.current.url ?? ''); }
    }, () => { setRemarks(''); clearEvidence(); });
  };
  const pickFile = (event: React.ChangeEvent<HTMLInputElement>) => {
    const selected = event.target.files?.[0]; if (!selected) return;
    const problem = evidenceFileError(selected);
    clearEvidence(); setError(problem ?? '');
    if (!problem) { setFile(selected); draft.current = { file: selected }; }
  };
  return <aside aria-labelledby="actions-heading" className="bg-white border border-[#E6D8C3] rounded-xl p-5 space-y-6">
    <h2 id="actions-heading" className="text-xl font-semibold">Official actions</h2>
    {error && <div ref={errorRef} tabIndex={-1} role="alert" className="p-3 rounded-lg bg-red-50 text-red-800 text-sm">{error}</div>}
    {success && <p role="status" className="p-3 rounded-lg bg-green-50 text-green-900 text-sm">{success}</p>}
    {busy && <p role="status" className="text-sm text-[#3F654C] flex items-center gap-2"><Loader2 aria-hidden="true" className="w-4 h-4 animate-spin" />Saving official update…</p>}
    {choices.length > 0 ? <form onSubmit={submitStatus}><fieldset disabled={busy} className="space-y-3"><legend className="font-semibold mb-3">Change status</legend>
      <label htmlFor="next-status" className="block text-sm">Next status</label><select id="next-status" value={target} onChange={e => { setTarget(e.target.value as IssueStatus); setConfirmation(null); }} className={inputClass}>{choices.map(status => <option key={status}>{status}</option>)}</select>
      <label htmlFor="status-message" className="block text-sm">Message <span className="text-[#6B6B65]">(optional)</span></label><textarea id="status-message" rows={3} maxLength={2000} value={message} onChange={e => setMessage(e.target.value)} className={inputClass} />
      {confirmation ? <div className="rounded-lg bg-amber-50 p-4 space-y-3 text-sm text-amber-950" role="group" aria-label="Confirm status change"><p>{confirmation === 'Closed' ? 'Close this report? Closed is final: it cannot be reopened through this workflow.' : 'Reopen this report? The current resolution will be cleared and the issue will return to In Progress.'}</p><div className="flex flex-wrap gap-2"><button ref={confirmRef} type="button" onClick={() => void changeStatus(confirmation)} className={buttonClass}>{confirmation === 'Closed' ? 'Confirm close' : 'Confirm reopen'}</button><button type="button" className="min-h-11 px-3 underline" onClick={() => setConfirmation(null)}>Cancel</button></div></div> : <button disabled={busy || !target} className={buttonClass}>Update status</button>}
    </fieldset></form> : <p className="text-sm text-[#6B6B65]">This report is closed. No further status changes are available; official comments can still be added.</p>}
    <form className="pt-5 border-t border-[#E6D8C3]" onSubmit={event => { event.preventDefault(); if (comment.trim()) void run(() => governmentAPI.comment(issue._id, comment.trim()), () => setComment('')); }}><fieldset disabled={busy} className="space-y-3"><legend className="font-semibold mb-3">Official comment</legend><label htmlFor="official-comment" className="block text-sm">Comment</label><textarea id="official-comment" rows={4} required maxLength={2000} value={comment} onChange={e => setComment(e.target.value)} aria-describedby="comment-count" className={inputClass} /><p id="comment-count" className="text-xs text-[#6B6B65] tabular-nums">{comment.trim().length} / 2000 characters</p><button disabled={busy || !comment.trim()} className={buttonClass}>Post comment</button></fieldset></form>
    {(current === 'Acknowledged' || current === 'In Progress') && <form className="pt-5 border-t border-[#E6D8C3]" onSubmit={submitResolution}><fieldset disabled={busy} className="space-y-3"><legend className="font-semibold mb-3">Resolve report</legend><label htmlFor="resolution-remarks" className="block text-sm">Resolution remarks</label><textarea id="resolution-remarks" rows={4} required minLength={10} maxLength={2000} value={remarks} onChange={e => setRemarks(e.target.value)} aria-describedby="remarks-count" className={inputClass} /><p id="remarks-count" className="text-xs text-[#6B6B65] tabular-nums">{remarks.trim().length} / 2000 characters · at least 10 required</p>
      <label htmlFor="resolution-image" className="block text-sm">Evidence image <span className="text-[#6B6B65]">(optional)</span></label><input ref={fileInput} id="resolution-image" type="file" accept="image/jpeg,image/png,image/webp" onChange={pickFile} className="block w-full text-sm file:mr-3 file:min-h-11 file:rounded-lg file:border file:border-[#C2A68C] file:bg-white file:px-3" aria-describedby="evidence-help" /><p id="evidence-help" className="text-xs text-[#6B6B65]">JPEG, PNG or WebP, up to 5 MB. Evidence will be publicly readable.</p>
      {preview && <div><img src={preview} alt="Selected resolution evidence preview" className="w-full max-h-52 rounded-lg object-contain bg-[#F5F5F0]" /><div className="flex items-center justify-between gap-2 mt-2 text-xs"><span className="break-all">{file?.name}</span><button type="button" onClick={clearEvidence} className="min-h-11 px-2 flex items-center gap-1 text-[#3F654C] underline"><X aria-hidden="true" className="w-3 h-3" />Remove</button></div></div>}
      {uploadedUrl && <p role="status" className="text-xs text-[#3F654C]">Evidence uploaded. A retry will reuse this image.</p>}
      <button disabled={busy || remarks.trim().length < 10} className={buttonClass}>Resolve report</button>
    </fieldset></form>}
  </aside>;
};
