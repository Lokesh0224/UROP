import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, it, expect } from 'vitest';
import { LocationSearch, PlaceSuggestions } from './LocationSearch';
import { parsePlaces } from '../../services/geocoding';
describe('location search semantics', () => {
  it('renders a labelled combobox, status region and clear control', () => {
    const html = renderToStaticMarkup(<LocationSearch selectedAddress="Chennai" onSelect={() => {}} />);
    expect(html).toContain('role="combobox"'); expect(html).toContain('aria-expanded="false"'); expect(html).toContain('role="status"'); expect(html).toContain('Clear location search'); expect(html).toContain('Selected place:');
  });
  it('renders contextual suggestions with listbox and active option semantics', () => {
    const places = parsePlaces({ results: [{ name: 'Adyar', formatted: 'Adyar, Chennai, Tamil Nadu', lat: 13, lon: 80 }] });
    const html = renderToStaticMarkup(<PlaceSuggestions places={places} active={0} id="places" onSelect={() => {}} />);
    expect(html).toContain('role="listbox"'); expect(html).toContain('id="places-0"'); expect(html).toContain('aria-selected="true"'); expect(html).toContain('Adyar, Chennai, Tamil Nadu');
  });
});
