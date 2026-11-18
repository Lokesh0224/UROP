import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { SubmissionReceipt } from './SubmissionReceipt';
import { UpvoteButton } from './UpvoteButton';
import { IssueSkeleton } from './IssueSkeleton';

describe('accessible motion fallbacks', () => {
  it('renders a readable report reference and action without animation or JavaScript', () => {
    const html = renderToStaticMarkup(<SubmissionReceipt receipt={{ id: 'actual-server-id', reference: 'AP-1042', kind: 'created' }} onView={() => {}} />);
    expect(html).toContain('Report submitted');
    expect(html).toContain('AP-1042');
    expect(html).not.toContain('actual-server-id');
    expect(html).toContain('View report');
    expect(html).toContain('submission-success-title');
  });
  it('distinguishes supporting an existing report from creating a new one', () => {
    const html = renderToStaticMarkup(<SubmissionReceipt receipt={{ id: 'existing-report', kind: 'supported' }} onView={() => {}} />);
    expect(html).toContain('Upvote added');
    expect(html).not.toContain('Your report was saved.');
  });
  it('keeps voted reports disabled, preserving the one-way upvote API', () => {
    const html = renderToStaticMarkup(<UpvoteButton issueId="report" count={8} voted onUpvote={vi.fn()} />);
    expect(html).toContain('aria-pressed="true"');
    expect(html).toContain('disabled=""');
    expect(html).toContain('Upvoted');
    expect(html).not.toContain('Unvote');
  });
  it('never makes illustrative records actionable', () => {
    const html = renderToStaticMarkup(<UpvoteButton issueId="sample" count={42} voted={false} readOnly onUpvote={vi.fn()} />);
    expect(html).toContain('Sample · read only');
    expect(html).toContain('disabled=""');
    expect(html).toContain('data-feedback="idle"');
  });
  it('provides an explicit quota state without a simulated vote', () => {
    const html = renderToStaticMarkup(<UpvoteButton issueId="report" count={8} voted={false} quotaExhausted onUpvote={vi.fn()} />);
    expect(html).toContain('Limit reached');
    expect(html).toContain('aria-pressed="false"');
    expect(html).toContain('disabled=""');
  });
  it('announces real loading while hiding decorative skeletons', () => {
    const html = renderToStaticMarkup(<IssueSkeleton />);
    expect(html).toContain('aria-busy="true"');
    expect(html).toContain('Loading civic reports');
    expect(html.match(/aria-hidden="true"/g)).toHaveLength(3);
  });
});
