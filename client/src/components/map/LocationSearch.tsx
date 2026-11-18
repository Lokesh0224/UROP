import React, { useEffect, useId, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { Search, X, Loader2, MapPin } from 'lucide-react';
import { hasGeocodingKey, Place, searchPlaces } from '../../services/geocoding';
import { createLocationSearch, nextSuggestion } from '../../utils/locationSearch';

function SearchAttribution() {
  return <span className="text-xs text-[#6B6B65]"><a href="https://www.geoapify.com/" target="_blank" rel="noreferrer" className="underline">Geoapify</a> · <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer" className="underline">© OpenStreetMap</a></span>;
}

export function PlaceSuggestions({ places, active, id, onSelect }: { places: Place[]; active: number; id: string; onSelect: (place: Place) => void }) {
  return <ul id={id} role="listbox" aria-label="Suggested locations" className="max-h-56 overflow-y-auto py-1">
    {places.map((place, index) => <li key={place.id} id={`${id}-${index}`} role="option" aria-selected={index === active} onMouseDown={(event) => event.preventDefault()} onClick={() => onSelect(place)} className={`cursor-pointer px-3 py-3 flex gap-2 text-sm ${index === active ? 'bg-[#E7EFE9] text-[#24432E]' : 'hover:bg-[#F5F5F0]'}`}>
      <MapPin aria-hidden="true" className="w-4 h-4 shrink-0 mt-0.5" /><span className="min-w-0 break-words"><span className="block font-semibold">{place.name}</span><span className="block text-xs text-[#4B4B45]">{place.address}</span></span>
    </li>)}
  </ul>;
}
export function LocationSearch({ onSelect, selectedAddress = '', onClear, showSelectedAddress = true }: { onSelect: (place: Place) => void; selectedAddress?: string; onClear?: () => void; showSelectedAddress?: boolean }) {
  const store = useMemo(() => createLocationSearch(searchPlaces), []);
  const state = useSyncExternalStore(store.subscribe, store.getSnapshot, store.getSnapshot);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const input = useRef<HTMLInputElement>(null);
  const id = useId();
  useEffect(() => () => store.dispose(), [store]);
  const select = (place: Place) => { store.clear(); setOpen(false); setActive(-1); onSelect(place); input.current?.focus(); };
  const shown = open && state.query.trim().length >= 3;
  useEffect(() => { if (active >= 0) document.getElementById(`${id}-list-${active}`)?.scrollIntoView({ block: 'nearest' }); }, [active, id]);
  return <div className="relative min-w-0 text-[#2D2D2D]" onKeyDown={(event) => { if (event.key === 'Escape' && shown) { event.preventDefault(); event.stopPropagation(); setOpen(false); setActive(-1); input.current?.focus(); } }} onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget as Node)) setOpen(false); }}>
    <label htmlFor={id} className="sr-only">Search locations</label>
    <div className="flex items-center gap-2 bg-white border border-[#C2A68C] rounded-xl px-3 focus-within:border-[#5D866C] focus-within:ring-2 focus-within:ring-[#5D866C]/20">
      <Search aria-hidden="true" className="w-5 h-5 shrink-0 text-[#2C5339]" />
      <input ref={input} id={id} role="combobox" aria-autocomplete="list" aria-expanded={shown} aria-controls={shown ? `${id}-list` : undefined} aria-activedescendant={shown && active >= 0 ? `${id}-list-${active}` : undefined} aria-describedby={`${id}-help`} disabled={!hasGeocodingKey} autoComplete="off" maxLength={200} spellCheck={false} placeholder="Address, area or landmark" value={state.query} onFocus={() => setOpen(true)} onChange={(event) => { setActive(-1); setOpen(true); store.setQuery(event.target.value); }} onKeyDown={(event) => {
        if (event.key === 'ArrowDown' || event.key === 'ArrowUp') { event.preventDefault(); setOpen(true); setActive(nextSuggestion(event.key, active, state.results.length)); }
        if (event.key === 'Enter') { event.preventDefault(); if (shown && active >= 0 && state.results[active]) select(state.results[active]); }
      }} className="location-search-input w-full min-w-0 min-h-12 border-0 bg-transparent text-base outline-none shadow-none disabled:text-[#4B4B45]" />
      {state.status === 'loading' && <Loader2 aria-hidden="true" className="w-4 h-4 shrink-0 motion-safe:animate-spin" />}
      {(state.query || selectedAddress) && <button type="button" aria-label="Clear location search" onClick={() => { store.clear(); setOpen(false); setActive(-1); onClear?.(); input.current?.focus(); }} className="shrink-0 min-h-11 min-w-11 flex items-center justify-center rounded-lg hover:bg-[#F5F5F0]"><X aria-hidden="true" className="w-4 h-4" /></button>}
    </div>
    <p id={`${id}-help`} className={hasGeocodingKey && (!state.query.trim() || state.query.trim().length >= 3) ? 'sr-only' : 'text-xs text-[#6B6B65] mt-1'}>
      {hasGeocodingKey ? state.query.trim().length > 0 && state.query.trim().length < 3 ? 'Type 3+ characters' : 'Search by address, area or landmark.' : 'Location search unavailable.'}
    </p>
    {selectedAddress && showSelectedAddress && <div className="mt-1 space-y-1"><p className="text-sm break-words"><span className="sr-only">Selected place: </span>{selectedAddress}</p><SearchAttribution /></div>}
    <p role="status" aria-live="polite" className="sr-only">{state.status === 'loading' ? 'Searching locations.' : state.status === 'success' ? `${state.results.length} locations found. Use arrow keys and Enter to choose.` : state.status === 'error' ? state.error : ''}</p>
    {shown && <div className="absolute top-full mt-1 inset-x-0 z-[1100] bg-white border border-[#C2C8C0] rounded-xl shadow-lg overflow-hidden">
      <PlaceSuggestions places={state.results} active={active} id={`${id}-list`} onSelect={select} />
      {state.results.length > 0 && <div className="px-3 py-2 border-t border-[#E6D8C3]"><SearchAttribution /></div>}
      {state.status === 'loading' && <p className="px-3 pb-3 text-sm">Searching…</p>}
      {state.status === 'success' && !state.results.length && <p className="px-3 pb-3 text-sm">Street not found? Search the area, then place a pin.</p>}
      {state.status === 'error' && <div className="px-3 pb-2 text-sm"><p>{state.error}</p><button type="button" className="min-h-11 font-semibold text-[#2C5339] underline" onClick={() => store.setQuery(state.query)}>Retry</button></div>}
    </div>}
  </div>;
}
