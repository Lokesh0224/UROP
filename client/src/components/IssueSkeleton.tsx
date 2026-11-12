import React from 'react';

export const IssueSkeleton: React.FC = () => (
  <div className="space-y-4" role="status" aria-label="Loading civic reports" aria-busy="true">
    <span className="sr-only">Loading civic reports…</span>
    {[0, 1, 2].map((item) => <div key={item} className="issue-skeleton" aria-hidden="true">
      <div className="skeleton-line skeleton-short" /><div className="skeleton-line" /><div className="skeleton-line" /><div className="skeleton-line skeleton-medium" />
    </div>)}
  </div>
);
