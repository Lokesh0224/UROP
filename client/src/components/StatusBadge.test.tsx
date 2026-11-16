import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { ISSUE_STATUSES } from '../types';
import { StatusBadge } from './StatusBadge';
describe('status badges', () => {
  it.each(ISSUE_STATUSES)('renders a readable %s variant', status => {
    const markup = renderToStaticMarkup(<StatusBadge status={status} />);
    expect(markup).toContain(status); expect(markup).toContain('text-'); expect(markup).toContain('bg-');
  });
  it('defaults legacy records to Reported', () => expect(renderToStaticMarkup(<StatusBadge />)).toContain('Reported'));
  it('distinguishes all variants', () => {
    const variants = ISSUE_STATUSES.map(status => renderToStaticMarkup(<StatusBadge status={status} />).match(/class="([^"]+)"/)?.[1]);
    expect(new Set(variants).size).toBe(5);
  });
});

it('renders explicit undefined status as Reported', () => expect(renderToStaticMarkup(<StatusBadge status={undefined} />)).toContain('Reported'));
