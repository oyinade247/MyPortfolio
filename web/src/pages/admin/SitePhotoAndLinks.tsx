import { useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api, ApiError, uploadToCloudinary } from '../../lib/api';
import type { Profile, Signature, SiteLink } from '../../lib/types';
import { ErrorState, Loading } from '../../components/ColdStart';

function readSize(url: string): Promise<{ width: number; height: number }> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve({ width: img.naturalWidth, height: img.naturalHeight });
    img.onerror = () => reject(new Error('Could not load that image URL.'));
    img.src = url;
  });
}

/** Profile photo: upload or paste, replace, or remove. Removing it does not delete the file from Cloudinary. */
export function PhotoEditor({ photoUrl, photoAlt }: { photoUrl: string | null; photoAlt: string }) {
  const qc = useQueryClient();
  const [alt, setAlt] = useState(photoAlt);
  const [url, setUrl] = useState('');
  const [msg, setMsg] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  const refresh = () => {
    qc.invalidateQueries({ queryKey: ['admin-site'] });
    qc.invalidateQueries({ queryKey: ['profile'] });
  };
  const fail = (e: unknown) => setMsg({ kind: 'err', text: e instanceof ApiError ? e.message : 'Something went wrong.' });

  const attach = async (file: File | null, pasted: string | null) => {
    setBusy(true);
    setMsg(null);
    try {
      const sig = await api<Signature>('/api/admin/images/signature', { method: 'POST' });
      let cloudinaryId: string;
      let secureUrl: string;
      if (sig.provider === 'stub') {
        if (!pasted) throw new ApiError(0, 'Local mode: paste a public image URL.');
        await readSize(pasted);
        cloudinaryId = `local/photo-${Date.now()}`;
        secureUrl = pasted;
      } else {
        if (!file) throw new ApiError(0, 'Choose an image file.');
        const up = await uploadToCloudinary(sig, file);
        cloudinaryId = up.public_id;
        secureUrl = up.secure_url;
      }
      await api<Profile>('/api/admin/site/photo', { method: 'PUT', body: { cloudinaryId, secureUrl, alt } });
      setUrl('');
      setMsg({ kind: 'ok', text: 'Photo updated.' });
      refresh();
    } catch (e) {
      fail(e);
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    if (!window.confirm('Remove your photo from the site?')) return;
    try {
      await api<Profile>('/api/admin/site/photo', { method: 'DELETE' });
      setMsg({ kind: 'ok', text: 'Photo removed.' });
      refresh();
    } catch (e) {
      fail(e);
    }
  };

  const saveAlt = async (e: FormEvent) => {
    e.preventDefault();
    if (!photoUrl) return;
    try {
      await api<Profile>('/api/admin/site/photo', { method: 'PATCH', body: { alt } });
      setMsg({ kind: 'ok', text: 'Description saved.' });
      refresh();
    } catch (err) {
      fail(err);
    }
  };

  return (
    <div className="form-section">
      <p className="mono" style={{ margin: 0 }}>06 // Photo</p>
      {photoUrl ? (
        <div className="row-actions" style={{ alignItems: 'flex-start' }}>
          <img src={photoUrl} alt="" width={120} height={150} style={{ width: 120, height: 150, objectFit: 'cover', border: '1px solid var(--line)' }} />
          <form onSubmit={saveAlt} style={{ flex: '1 1 240px', display: 'grid', gap: 8 }}>
            <label className="field"><span>Description (alt text)</span><input type="text" value={alt} maxLength={200} onChange={(e) => setAlt(e.target.value)} /></label>
            <div className="row-actions">
              <button type="submit" className="btn" disabled={busy}>Save description</button>
              <button type="button" className="btn danger" onClick={remove} disabled={busy}>Remove photo</button>
            </div>
          </form>
        </div>
      ) : (
        <p className="notice" style={{ padding: 0 }}>No photo. Add one below and it appears beside your name on the home page.</p>
      )}
      <div className="form-grid">
        <label className="field">
          <span>Upload a new photo (jpg, png, webp)</span>
          <input type="file" accept="image/jpeg,image/png,image/webp" disabled={busy} onChange={(e) => { const f = e.target.files?.[0] ?? null; if (f) attach(f, null); e.target.value = ''; }} />
        </label>
        <form onSubmit={(e) => { e.preventDefault(); attach(null, url.trim()); }} className="row-actions">
          <input type="url" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="Or paste an image URL (local mode)" style={{ flex: '1 1 260px' }} />
          <button type="submit" className="btn" disabled={busy || !url}>Use URL</button>
        </form>
      </div>
      {msg && <p className={msg.kind === 'err' ? 'error-box' : 'notice'} role={msg.kind === 'err' ? 'alert' : 'status'}>{msg.text}</p>}
    </div>
  );
}

/** Extra links shown on the home page. Add, edit, reorder, and remove. */
export function LinksEditor() {
  const qc = useQueryClient();
  const list = useQuery({ queryKey: ['admin-links'], queryFn: () => api<SiteLink[]>('/api/admin/links') });
  const [label, setLabel] = useState('');
  const [url, setUrl] = useState('');
  const [msg, setMsg] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);

  const refresh = () => {
    qc.invalidateQueries({ queryKey: ['admin-links'] });
    qc.invalidateQueries({ queryKey: ['site-links'] });
  };
  const fail = (e: unknown) => setMsg({ kind: 'err', text: e instanceof ApiError ? e.message : 'Something went wrong.' });

  const create = useMutation({
    mutationFn: () => api<SiteLink>('/api/admin/links', { method: 'POST', body: { label: label.trim(), url: url.trim(), sortOrder: (list.data?.length ?? 0) + 1 } }),
    onSuccess: () => { setLabel(''); setUrl(''); setMsg({ kind: 'ok', text: 'Link added.' }); refresh(); },
    onError: fail,
  });

  const update = useMutation({
    mutationFn: (l: SiteLink) => api<SiteLink>(`/api/admin/links/${l.id}`, { method: 'PUT', body: { label: l.label, url: l.url, sortOrder: l.sortOrder } }),
    onSuccess: () => { setMsg({ kind: 'ok', text: 'Saved.' }); refresh(); },
    onError: fail,
  });

  const remove = useMutation({
    mutationFn: (id: string) => api(`/api/admin/links/${id}`, { method: 'DELETE' }),
    onSuccess: () => { setMsg({ kind: 'ok', text: 'Link removed.' }); refresh(); },
    onError: fail,
  });

  const move = (index: number, dir: -1 | 1) => {
    const rows = list.data ?? [];
    const j = index + dir;
    if (j < 0 || j >= rows.length) return;
    const a = { ...rows[index], sortOrder: rows[j].sortOrder };
    const b = { ...rows[j], sortOrder: rows[index].sortOrder };
    update.mutate(a);
    update.mutate(b);
  };

  return (
    <div className="form-section">
      <p className="mono" style={{ margin: 0 }}>08 // Links</p>
      <p className="notice" style={{ padding: 0 }}>GitHub, LinkedIn, and the CV are already shown. Add anything else here, such as a blog or a portfolio site.</p>
      <Loading pending={list.isPending} label="Loading links" />
      {list.isError && <ErrorState message={(list.error as Error).message} onRetry={() => list.refetch()} />}
      {list.data?.map((l, i) => (
        <div key={l.id} className="row-actions" style={{ alignItems: 'flex-end', borderBottom: '1px solid var(--line)', paddingBottom: 10 }}>
          <label className="field" style={{ flex: '1 1 160px' }}><span>Label</span>
            <input type="text" defaultValue={l.label} maxLength={60} onBlur={(e) => { if (e.target.value !== l.label) update.mutate({ ...l, label: e.target.value }); }} />
          </label>
          <label className="field" style={{ flex: '2 1 260px' }}><span>URL (https)</span>
            <input type="url" defaultValue={l.url} onBlur={(e) => { if (e.target.value !== l.url) update.mutate({ ...l, url: e.target.value }); }} />
          </label>
          <button type="button" className="btn" aria-label={`Move ${l.label} up`} onClick={() => move(i, -1)} disabled={i === 0}>↑</button>
          <button type="button" className="btn" aria-label={`Move ${l.label} down`} onClick={() => move(i, 1)} disabled={i === (list.data?.length ?? 1) - 1}>↓</button>
          <button type="button" className="btn danger" onClick={() => { if (window.confirm(`Remove ${l.label}?`)) remove.mutate(l.id); }}>Remove</button>
        </div>
      ))}
      <form onSubmit={(e) => { e.preventDefault(); create.mutate(); }} className="row-actions" style={{ alignItems: 'flex-end' }}>
        <label className="field" style={{ flex: '1 1 160px' }}><span>New label</span><input type="text" value={label} maxLength={60} onChange={(e) => setLabel(e.target.value)} /></label>
        <label className="field" style={{ flex: '2 1 260px' }}><span>New URL (https)</span><input type="url" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://" /></label>
        <button type="submit" className="btn primary" disabled={!label.trim() || !url.trim() || create.isPending}>Add link</button>
      </form>
      {msg && <p className={msg.kind === 'err' ? 'error-box' : 'notice'} role={msg.kind === 'err' ? 'alert' : 'status'}>{msg.text}</p>}
    </div>
  );
}
