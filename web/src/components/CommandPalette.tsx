import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import Fuse from 'fuse.js';
import { api } from '../lib/api';
import type { ProjectSummary } from '../lib/types';
import { useTheme } from '../theme';
import { OPEN_PALETTE } from './Layout';

type Command = { id: string; group: string; label: string; keywords: string; run: () => void };

export function CommandPalette() {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  const navigate = useNavigate();
  const { toggle } = useTheme();
  const inputRef = useRef<HTMLInputElement>(null);

  const projects = useQuery({ queryKey: ['projects', ''], queryFn: () => api<ProjectSummary[]>('/api/v1/projects'), enabled: open });

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setOpen((o) => !o);
      }
      if (e.key === 'Escape') setOpen(false);
    };
    const onOpen = () => setOpen(true);
    window.addEventListener('keydown', onKey);
    window.addEventListener(OPEN_PALETTE, onOpen);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener(OPEN_PALETTE, onOpen);
    };
  }, []);

  useEffect(() => {
    if (open) {
      setQuery('');
      setActive(0);
      queueMicrotask(() => inputRef.current?.focus());
    }
  }, [open]);

  const commands = useMemo<Command[]>(() => {
    const go = (to: string) => () => {
      setOpen(false);
      navigate(to);
    };
    const list: Command[] = [];
    (projects.data ?? []).forEach((p) =>
      list.push({ id: `p-${p.id}`, group: 'Projects', label: p.title, keywords: `${p.summary} ${p.tags.map((t) => t.name).join(' ')}`, run: go(`/projects/${p.slug}`) }),
    );
    list.push({ id: 'a-home', group: 'Actions', label: 'Go to index', keywords: 'home all projects', run: go('/') });
    list.push({ id: 'a-theme', group: 'Actions', label: 'Toggle light / dark theme', keywords: 'theme light dark', run: () => { toggle(); setOpen(false); } });
    list.push({ id: 'a-top', group: 'Actions', label: 'Scroll to top', keywords: 'top', run: () => { window.scrollTo({ top: 0 }); setOpen(false); } });
    return list;
  }, [projects.data, navigate, toggle]);

  const results = useMemo(() => {
    if (!query.trim()) return commands;
    const fuse = new Fuse(commands, { keys: ['label', 'keywords'], threshold: 0.35 });
    return fuse.search(query).map((r) => r.item);
  }, [commands, query]);

  if (!open) return null;

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setActive((a) => Math.min(a + 1, results.length - 1)); }
    if (e.key === 'ArrowUp') { e.preventDefault(); setActive((a) => Math.max(a - 1, 0)); }
    if (e.key === 'Enter' && results[active]) { e.preventDefault(); results[active].run(); }
  };

  return (
    <div className="palette-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget) setOpen(false); }}>
      <div className="palette" role="dialog" aria-modal="true" aria-label="Command palette">
        <input
          ref={inputRef}
          type="text"
          placeholder="Search projects, tech, actions"
          aria-label="Search projects, tech, and actions"
          aria-controls="palette-results"
          aria-activedescendant={results[active] ? `opt-${results[active].id}` : undefined}
          value={query}
          onChange={(e) => { setQuery(e.target.value); setActive(0); }}
          onKeyDown={onKeyDown}
        />
        <ul id="palette-results" role="listbox">
          {results.length === 0 && <li className="notice" style={{ padding: 16 }}>No matches</li>}
          {results.map((c, i) => (
            <li key={c.id} role="none">
              <button
                id={`opt-${c.id}`}
                type="button"
                role="option"
                aria-selected={i === active}
                onMouseEnter={() => setActive(i)}
                onClick={c.run}
              >
                <span className="idx">{c.group}</span>
                <span>{c.label}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
