import { useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api, ApiError } from '../../lib/api';
import type { Experience, ExperienceKind } from '../../lib/types';
import { ErrorState, Loading } from '../../components/ColdStart';

type Draft = {
  kind: ExperienceKind;
  organization: string;
  role: string;
  location: string;
  startsOn: string;
  endsOn: string;
  summary: string;
  stack: string;
  sortOrder: number;
};

const EMPTY: Draft = { kind: 'EMPLOYMENT', organization: '', role: '', location: '', startsOn: '', endsOn: '', summary: '', stack: '', sortOrder: 0 };

function fromEntry(e: Experience): Draft {
  return {
    kind: e.kind,
    organization: e.organization,
    role: e.role,
    location: e.location ?? '',
    startsOn: e.startsOn,
    endsOn: e.endsOn ?? '',
    summary: e.summary ?? '',
    stack: e.stack.join(', '),
    sortOrder: e.sortOrder,
  };
}

function toBody(d: Draft) {
  return {
    kind: d.kind,
    organization: d.organization.trim(),
    role: d.role.trim(),
    location: d.location.trim() || null,
    startsOn: d.startsOn,
    endsOn: d.endsOn || null,
    summary: d.summary.trim() || null,
    stack: d.stack.split(',').map((s) => s.trim()).filter(Boolean),
    sortOrder: d.sortOrder,
  };
}

function EntryForm({ initial, onSave, onCancel, onDelete, busy }: {
  initial: Draft;
  onSave: (d: Draft) => void;
  onCancel?: () => void;
  onDelete?: () => void;
  busy: boolean;
}) {
  const [d, setD] = useState<Draft>(initial);
  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => setD((f) => ({ ...f, [k]: v }));
  const submit = (e: FormEvent) => {
    e.preventDefault();
    onSave(d);
  };
  return (
    <form onSubmit={submit} className="form-grid" style={{ gap: 12 }}>
      <div style={{ display: 'grid', gap: 12, gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))' }}>
        <label className="field"><span>Type</span>
          <select value={d.kind} onChange={(e) => set('kind', e.target.value as ExperienceKind)}>
            <option value="EMPLOYMENT">Employment</option>
            <option value="CONTRACT">Contract</option>
          </select>
        </label>
        <label className="field"><span>Organisation</span><input type="text" value={d.organization} maxLength={120} onChange={(e) => set('organization', e.target.value)} required /></label>
        <label className="field"><span>Role</span><input type="text" value={d.role} maxLength={120} onChange={(e) => set('role', e.target.value)} required /></label>
        <label className="field"><span>Location</span><input type="text" value={d.location} maxLength={120} onChange={(e) => set('location', e.target.value)} /></label>
        <label className="field"><span>Start</span><input type="date" value={d.startsOn} onChange={(e) => set('startsOn', e.target.value)} required /></label>
        <label className="field"><span>End (blank = current)</span><input type="date" value={d.endsOn} onChange={(e) => set('endsOn', e.target.value)} /></label>
      </div>
      <label className="field"><span>Summary</span><textarea value={d.summary} maxLength={1000} onChange={(e) => set('summary', e.target.value)} rows={3} /></label>
      <label className="field"><span>Stack (comma separated)</span><input type="text" value={d.stack} onChange={(e) => set('stack', e.target.value)} placeholder="Java, Spring Boot, PostgreSQL" /></label>
      <div className="row-actions">
        <button type="submit" className="btn primary" disabled={busy}>{busy ? 'Saving' : 'Save entry'}</button>
        {onCancel && <button type="button" className="btn" onClick={onCancel}>Cancel</button>}
        {onDelete && <button type="button" className="btn danger" onClick={onDelete} disabled={busy}>Delete</button>}
      </div>
    </form>
  );
}

export function ExperienceAdmin() {
  const qc = useQueryClient();
  const list = useQuery({ queryKey: ['admin-experience'], queryFn: () => api<Experience[]>('/api/admin/experience') });
  const [editing, setEditing] = useState<string | null>(null);
  const [message, setMessage] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);

  const refresh = () => {
    qc.invalidateQueries({ queryKey: ['admin-experience'] });
    qc.invalidateQueries({ queryKey: ['experience'] });
  };
  const fail = (e: unknown) => setMessage({ kind: 'err', text: e instanceof ApiError ? e.message : 'Something went wrong.' });

  const save = useMutation({
    mutationFn: ({ id, d }: { id: string | null; d: Draft }) =>
      id
        ? api<Experience>(`/api/admin/experience/${id}`, { method: 'PUT', body: toBody(d) })
        : api<Experience>('/api/admin/experience', { method: 'POST', body: toBody(d) }),
    onSuccess: () => { setMessage({ kind: 'ok', text: 'Saved. The public site updates within a minute.' }); setEditing(null); refresh(); },
    onError: fail,
  });

  const remove = useMutation({
    mutationFn: (id: string) => api(`/api/admin/experience/${id}`, { method: 'DELETE' }),
    onSuccess: () => { setMessage({ kind: 'ok', text: 'Entry deleted.' }); setEditing(null); refresh(); },
    onError: fail,
  });

  const [adding, setAdding] = useState(false);

  return (
    <section style={{ paddingBottom: 48 }}>
      <div className="row-actions" style={{ justifyContent: 'space-between', padding: '24px 0 8px' }}>
        <h1 className="heading">Experience &amp; contracts</h1>
        <button type="button" className="btn primary" onClick={() => setAdding((a) => !a)}>{adding ? 'Close' : 'Add entry'}</button>
      </div>
      <p className="notice" style={{ padding: '0 0 16px' }}>Employment and contract work appear as two timelines on the home page. Leave the end date blank for a current role.</p>

      {message && <p className={message.kind === 'err' ? 'error-box' : 'notice'} role={message.kind === 'err' ? 'alert' : 'status'}>{message.text}</p>}

      {adding && (
        <div className="form-section" style={{ marginBottom: 24 }}>
          <p className="mono" style={{ margin: 0 }}>New entry</p>
          <EntryForm initial={EMPTY} busy={save.isPending} onSave={(d) => save.mutate({ id: null, d })} onCancel={() => setAdding(false)} />
        </div>
      )}

      <Loading pending={list.isPending} label="Loading entries" />
      {list.isError && <ErrorState message={(list.error as Error).message} onRetry={() => list.refetch()} />}
      {list.data && list.data.length === 0 && !adding && <p className="notice">No entries yet.</p>}

      {list.data?.map((e) => (
        <div key={e.id} className="form-section" style={{ marginBottom: 16 }}>
          {editing === e.id ? (
            <EntryForm
              initial={fromEntry(e)}
              busy={save.isPending || remove.isPending}
              onSave={(d) => save.mutate({ id: e.id, d })}
              onCancel={() => setEditing(null)}
              onDelete={() => { if (window.confirm(`Delete ${e.role} at ${e.organization}?`)) remove.mutate(e.id); }}
            />
          ) : (
            <div className="row-actions" style={{ justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <div style={{ minWidth: 0 }}>
                <p className="mono" style={{ margin: 0 }}>{e.kind === 'CONTRACT' ? 'Contract' : 'Employment'} · {e.startsOn} → {e.endsOn ?? 'now'}</p>
                <p style={{ margin: '4px 0 0', fontSize: 20 }}>{e.role} <span className="muted">· {e.organization}</span></p>
                {e.stack.length > 0 && <p className="mono" style={{ margin: '6px 0 0' }}>{e.stack.join(' · ')}</p>}
              </div>
              <button type="button" className="btn" onClick={() => setEditing(e.id)}>Edit</button>
            </div>
          )}
        </div>
      ))}
    </section>
  );
}
