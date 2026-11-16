import React from 'react';
import { IssueStatus } from '../types';

const styles: Record<IssueStatus, string> = {
  Reported: 'bg-stone-100 text-stone-800',
  Acknowledged: 'bg-sky-50 text-sky-900',
  'In Progress': 'bg-amber-50 text-amber-900',
  Resolved: 'bg-green-50 text-green-900',
  Closed: 'bg-slate-100 text-slate-700',
};
export const StatusBadge: React.FC<{ status?: IssueStatus }> = ({ status = 'Reported' }) => (
  <span className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold whitespace-nowrap ${styles[status] ?? styles.Reported}`}>{status}</span>
);
