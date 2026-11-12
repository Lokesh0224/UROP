import React, { useEffect, useRef } from 'react';
import { ArrowRight } from 'lucide-react';
import { ReportReceipt } from '../utils/confirmedAction';

export const SubmissionReceipt: React.FC<{ receipt: ReportReceipt; onView: () => void }> = ({ receipt, onView }) => {
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => { heading.current?.focus(); }, []);
  return (
    <section className="submission-receipt" aria-labelledby="submission-success-title">
      <div className="receipt-seal" aria-hidden="true">
        <svg viewBox="0 0 64 64" fill="none" className="success-check">
          <circle cx="32" cy="32" r="27" />
          <path d="M20 32.5 28 40 44 24" pathLength="1" />
        </svg>
      </div>
      <div className="receipt-copy">
        <h3 id="submission-success-title" ref={heading} tabIndex={-1}>{receipt.kind === 'created' ? 'Your report is recorded.' : 'Your support is recorded.'}</h3>
        <p className="receipt-label">Recorded in Civic Sense</p>
        <p role="status">{receipt.kind === 'created' ? 'Your report was saved. Keep this reference when following up.' : 'Your upvote was added to the existing report.'}<span className="sr-only"> Report reference {receipt.id}.</span></p>
        <dl className="receipt-reference"><dt>Report reference</dt><dd>{receipt.id}</dd></dl>
        <button type="button" className="receipt-view motion-button" onClick={onView}>View report <ArrowRight size={17} aria-hidden="true" /></button>
      </div>
    </section>
  );
};
