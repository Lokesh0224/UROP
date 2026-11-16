import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { PublicIssueEvent } from '../types';
import { CitizenTimelineEntries } from './CitizenIssueTimeline';
import { UpvoteButton } from './UpvoteButton';
import { closedSupportMessage } from '../utils/upvoteState';
describe('citizen-safe history and support controls', () => {
  it('never renders actor identities, even when unexpected fields are present', () => {
    const events = [{ type: 'official_comment', actorRole: 'government', actorId: { name: 'Private Official', email: 'private@example.test' }, actorName: 'Private Official', message: '<script>alert(1)</script>', createdAt: '2026-01-02' }, { type: 'created', actorRole: 'citizen', actorId: 'secret-actor-id', createdAt: '2026-01-01' }] as unknown as PublicIssueEvent[];
    const markup = renderToStaticMarkup(<CitizenTimelineEntries events={events} />);
    for (const forbidden of ['Private Official', 'private@example.test', 'secret-actor-id', '<script>']) expect(markup).not.toContain(forbidden);
    expect(markup).toContain('&lt;script&gt;'); expect(markup).toContain('Official government update');
    expect(markup.indexOf('Reported')).toBeLessThan(markup.indexOf('Government update'));
  });
  it('renders nothing for an empty/sample history', () => expect(renderToStaticMarkup(<CitizenTimelineEntries events={[]} />)).toBe(''));
  it.each(['Resolved', 'Closed'] as const)('keeps a visibly explained, accessible disabled support control for %s', status => {
    const reason = closedSupportMessage(status);
    const markup = renderToStaticMarkup(<UpvoteButton issueId="report" count={2} voted={false} disabled disabledReason={reason} onUpvote={async () => {}} />);
    expect(markup).toContain(reason); expect(markup).toContain('aria-disabled="true"');
    const description = markup.match(/aria-describedby="([^"]+)"/)?.[1]; expect(description).toBeTruthy(); expect(markup).toContain(`id="${description}"`);
    expect(markup).not.toMatch(/class="sr-only"[^>]*>This issue/);
  });
});
