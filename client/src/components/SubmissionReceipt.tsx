import React, { useEffect, useRef } from 'react';
import { Check } from 'lucide-react';
import { ReportReceipt } from '../utils/confirmedAction';

export const SubmissionReceipt: React.FC<{ receipt: ReportReceipt; onView: () => void }> = ({ receipt, onView }) => {
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => { heading.current?.focus(); }, []);
  return (
    <section aria-labelledby="submission-success-title" className="space-y-4">
      <div className="flex items-center gap-3">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#5D866C]/10 text-[#5D866C]"><Check aria-hidden="true" className="h-5 w-5" /></span>
        <h3 id="submission-success-title" ref={heading} tabIndex={-1} className="text-lg font-semibold text-[#2D2D2D]">{receipt.kind === 'created' ? 'Report submitted' : 'Upvote added'}</h3>
      </div>
      {receipt.reference && <p className="text-sm text-[#6B6B65]">Reference <span className="font-semibold text-[#2D2D2D] tabular-nums">{receipt.reference}</span></p>}
      <button type="button" className="min-h-11 rounded-lg bg-[#5D866C] px-4 py-2 text-sm font-semibold text-white hover:bg-[#4E725B]" onClick={onView}>View report</button>
    </section>
  );
};
