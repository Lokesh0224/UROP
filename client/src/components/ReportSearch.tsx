import React, { useEffect, useId, useRef, useState } from 'react';
import { Search, X } from 'lucide-react';
import { useLocation, useNavigate } from 'react-router-dom';
import { issueAPI, ReportSuggestion } from '../services/api';

export const ReportSearch: React.FC = () => {
  const { pathname, search } = useLocation();
  const navigate = useNavigate();
  const id = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState(() => new URLSearchParams(search).get('q') || '');
  const [matches, setMatches] = useState<ReportSuggestion[]>([]);
  const [status, setStatus] = useState<'idle' | 'loading' | 'ready' | 'error'>('idle');
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const trimmed = query.trim();
  const shown = open && trimmed.length >= 2;

  useEffect(() => {
    setQuery((new URLSearchParams(search).get('q') || '').slice(0, 100));
    setOpen(false);
    setActive(-1);
  }, [pathname, search]);

  useEffect(() => {
    setMatches([]);
    setActive(-1);
    if (trimmed.length < 2) { setStatus('idle'); return; }
    setStatus('loading');
    const controller = new AbortController();
    let current = true;
    const timer = setTimeout(() => {
      issueAPI.searchReports(trimmed, controller.signal).then(results => {
        if (current) { setMatches(results); setStatus('ready'); }
      }).catch(() => { if (current) setStatus('error'); });
    }, 250);
    return () => { current = false; clearTimeout(timer); controller.abort(); };
  }, [trimmed]);

  const showResults = () => {
    setOpen(false);
    setActive(-1);
    navigate(trimmed ? `/dashboard?q=${encodeURIComponent(trimmed)}` : '/dashboard');
    inputRef.current?.blur();
  };
  const select = (index: number) => {
    if (index >= 0 && index < matches.length) {
      setOpen(false);
      navigate(`/issue/${encodeURIComponent(matches[index]._id)}`);
      inputRef.current?.blur();
    } else showResults();
  };
  const clear = () => {
    setQuery(''); setMatches([]); setOpen(false); setActive(-1);
    if (pathname === '/dashboard' && new URLSearchParams(search).has('q')) {
      const params = new URLSearchParams(search); params.delete('q');
      navigate(`/dashboard${params.size ? `?${params}` : ''}`);
    }
    inputRef.current?.focus();
  };

  return (
    <div className="relative w-full" onBlur={event => {
      if (!event.currentTarget.contains(event.relatedTarget as Node)) { setOpen(false); setActive(-1); }
    }}>
      <form role="search" onSubmit={event => { event.preventDefault(); showResults(); }}>
        <Search aria-hidden="true" className="absolute left-4 top-4 w-4 h-4 text-[#6B6B65] pointer-events-none" />
        <input
          ref={inputRef}
          type="search"
          role="combobox"
          aria-label="Search reports"
          aria-autocomplete="list"
          aria-expanded={shown}
          aria-controls={shown ? `${id}-results` : undefined}
          aria-activedescendant={shown && active >= 0 ? `${id}-option-${active}` : undefined}
          autoComplete="off"
          maxLength={100}
          placeholder="Search reports or AP number…"
          value={query}
          onChange={event => { setQuery(event.target.value); setOpen(true); setActive(-1); }}
          onFocus={() => setOpen(true)}
          onKeyDown={event => {
            if (event.nativeEvent.isComposing) return;
            if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
              if (trimmed.length < 2) return;
              event.preventDefault(); setOpen(true);
              const count = matches.length + 1;
              setActive(previous => event.key === 'ArrowDown' ? (previous + 1) % count : previous <= 0 ? count - 1 : previous - 1);
            } else if (event.key === 'Escape') {
              event.preventDefault(); event.stopPropagation(); setOpen(false); setActive(-1);
            } else if (event.key === 'Enter' && shown) {
              event.preventDefault(); select(active);
            }
          }}
          className="w-full h-12 pl-11 pr-12 bg-white border border-[#C2A68C] rounded-xl text-base text-[#2D2D2D] placeholder-[#6B6B65] focus:outline-none focus:border-[#5D866C] focus:ring-2 focus:ring-[#5D866C]/20 transition-colors [&::-webkit-search-cancel-button]:appearance-none"
        />
        {query && <button type="button" onClick={clear} aria-label="Clear search" className="absolute right-0 top-0 flex h-12 w-12 items-center justify-center rounded-xl text-[#6B6B65] hover:text-[#2D2D2D]"><X aria-hidden="true" className="w-4 h-4" /></button>}
      </form>
      {shown && (
        <div className="absolute top-full inset-x-0 mt-2 z-[60] rounded-xl bg-white border border-[#E6D8C3] shadow-lg overflow-hidden">
          <p role="status" className={status === 'ready' && matches.length ? 'sr-only' : 'px-4 pt-3 pb-2 text-xs text-[#6B6B65]'}>
            {status === 'loading' ? 'Searching…' : status === 'error' ? 'Suggestions unavailable. Press Enter to search.' : matches.length ? `${matches.length} ${matches.length === 1 ? 'suggestion' : 'suggestions'} available.` : 'No matching reports.'}
          </p>
          <ul id={`${id}-results`} role="listbox" aria-label="Matching reports" className="max-h-80 overflow-y-auto p-1">
            {matches.map((issue, index) => (
              <li key={issue._id} id={`${id}-option-${index}`} role="option" aria-selected={active === index} onMouseDown={event => event.preventDefault()} onClick={() => select(index)} className={`cursor-pointer rounded-lg px-3 py-3 ${active === index ? 'bg-[#E7EFE9]' : 'hover:bg-[#F5F5F0]'}`}>
                <span className="block text-sm text-[#2D2D2D] line-clamp-1">{issue.description}</span>
                <span className="block mt-1 text-xs text-[#6B6B65] truncate">{[issue.reference, issue.label || issue.category, issue.location.locality || issue.location.city].filter(Boolean).join(' · ')}</span>
              </li>
            ))}
            <li id={`${id}-option-${matches.length}`} role="option" aria-selected={active === matches.length} onMouseDown={event => event.preventDefault()} onClick={showResults} className={`cursor-pointer rounded-lg px-3 py-3 text-sm font-medium text-[#3F654C] break-words ${active === matches.length ? 'bg-[#E7EFE9]' : 'hover:bg-[#F5F5F0]'}`}>
              Search for “{trimmed}”
            </li>
          </ul>
        </div>
      )}
    </div>
  );
};
