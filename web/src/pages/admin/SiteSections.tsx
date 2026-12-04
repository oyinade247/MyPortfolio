import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { api, ApiError, uploadToCloudinary } from '../../lib/api';
import { sfx } from '../../lib/sound';
import type { Profile, Sections, SoundSignature } from '../../lib/types';

const SECTION_LABELS: Array<{ key: keyof Sections; label: string; hint: string }> = [
  { key: 'photo', label: 'Photo', hint: 'Your picture beside the headline' },
  { key: 'stack', label: 'Stack', hint: 'Read-only list of technologies with counts' },
  { key: 'works', label: 'Works', hint: 'Projects, grouped by stack' },
  { key: 'experience', label: 'Experience', hint: 'Employment timeline' },
  { key: 'contracts', label: 'Contracts', hint: 'Contract timeline' },
  { key: 'links', label: 'Links', hint: 'Links band with clickable entries' },
];

/** Turn each home-page section on or off. Hidden sections keep their content, so turning them back on restores it. */
export function SectionsEditor({ sections }: { sections: Sections }) {
  const qc = useQueryClient();
  const [msg, setMsg] = useState<string | null>(null);
  const save = useMutation({
    mutationFn: (next: Sections) => api<Profile>('/api/admin/site/sections', { method: 'PUT', body: next }),
    onSuccess: () => {
      setMsg('Saved. The public site updates within a minute.');
      qc.invalidateQueries({ queryKey: ['admin-site'] });
      qc.invalidateQueries({ queryKey: ['profile'] });
    },
    onError: (e) => setMsg(e instanceof ApiError ? e.message : 'Something went wrong.'),
  });

  return (
    <div className="form-section">
      <p className="mono" style={{ margin: 0 }}>09 // Sections on the home page</p>
      <ul style={{ listStyle: 'none', margin: 0, padding: 0 }}>
        {SECTION_LABELS.map(({ key, label, hint }) => (
          <li key={key} className="row-actions" style={{ justifyContent: 'space-between', borderBottom: '1px solid var(--line)', padding: '12px 0' }}>
            <div>
              <p style={{ margin: 0 }}>{label}</p>
              <p className="mono" style={{ margin: '2px 0 0' }}>{hint}</p>
            </div>
            <label className="row-actions" style={{ cursor: 'pointer' }}>
              <input
                type="checkbox"
                role="switch"
                aria-label={`Show ${label}`}
                checked={sections[key]}
                disabled={save.isPending}
                onChange={(e) => save.mutate({ ...sections, [key]: e.target.checked })}
              />
              <span className="mono">{sections[key] ? 'On' : 'Off'}</span>
            </label>
          </li>
        ))}
      </ul>
      {msg && <p className="notice" role="status">{msg}</p>}
    </div>
  );
}

/** Background sound track, uploaded by the admin. It loops quietly on the public site when sound is on. */
export function SoundTrackEditor({ soundUrl }: { soundUrl: string | null }) {
  const qc = useQueryClient();
  const [url, setUrl] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);

  const refresh = () => {
    qc.invalidateQueries({ queryKey: ['admin-site'] });
    qc.invalidateQueries({ queryKey: ['profile'] });
  };

  const attach = async (file: File | null, pasted: string | null) => {
    setBusy(true);
    setMsg(null);
    try {
      const sig = await api<SoundSignature>('/api/admin/site/sound/signature', { method: 'POST' });
      let cloudinaryId: string;
      let secureUrl: string;
      if (sig.provider === 'stub') {
        if (!pasted) throw new ApiError(0, 'Local mode: paste an https link to an mp3, ogg, or wav file.');
        cloudinaryId = `local/sound-${Date.now()}`;
        secureUrl = pasted;
      } else {
        if (!file) throw new ApiError(0, 'Choose an audio file.');
        const up = await uploadToCloudinary(sig, file, 'video');
        cloudinaryId = up.public_id;
        secureUrl = up.secure_url;
      }
      await api<Profile>('/api/admin/site/sound', { method: 'PUT', body: { cloudinaryId, secureUrl } });
      setUrl('');
      setMsg({ kind: 'ok', text: 'Sound track saved. Turn sound on above to hear it on the site.' });
      refresh();
    } catch (e) {
      setMsg({ kind: 'err', text: e instanceof ApiError ? e.message : 'Upload failed.' });
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    if (!window.confirm('Remove the sound track? The short tones will still play when sound is on.')) return;
    try {
      await api<Profile>('/api/admin/site/sound', { method: 'DELETE' });
      setMsg({ kind: 'ok', text: 'Sound track removed.' });
      refresh();
    } catch (e) {
      setMsg({ kind: 'err', text: e instanceof ApiError ? e.message : 'Could not remove the track.' });
    }
  };

  const preview = () => {
    if (!soundUrl) return;
    const a = new Audio(soundUrl);
    a.volume = 0.3;
    void a.play().catch(() => setMsg({ kind: 'err', text: 'The browser blocked playback. Try again after clicking.' }));
    window.setTimeout(() => a.pause(), 8000);
  };

  return (
    <div className="form-section">
      <p className="mono" style={{ margin: 0 }}>10 // Sound track</p>
      <p className="notice" style={{ padding: 0 }}>Upload an mp3, ogg, or wav file up to 8 MB. It loops quietly and starts after a visitor's first click.</p>
      {soundUrl ? (
        <div className="row-actions">
          <span className="mono">Track: {soundUrl.split('/').pop()}</span>
          <button type="button" className="btn" onClick={preview} disabled={busy}>Preview (8 s)</button>
          <button type="button" className="btn danger" onClick={remove} disabled={busy}>Remove track</button>
        </div>
      ) : (
        <p className="notice" style={{ padding: 0 }}>No track uploaded. The short tones still work when sound is on.</p>
      )}
      <div className="form-grid">
        <label className="field">
          <span>Upload an audio file</span>
          <input type="file" accept="audio/mpeg,audio/ogg,audio/wav" disabled={busy} onChange={(e) => { const f = e.target.files?.[0] ?? null; if (f) attach(f, null); e.target.value = ''; }} />
        </label>
        <form onSubmit={(e) => { e.preventDefault(); attach(null, url.trim()); }} className="row-actions">
          <input type="url" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="Or paste an https link (local mode)" style={{ flex: '1 1 260px' }} />
          <button type="submit" className="btn" disabled={busy || !url}>Use link</button>
        </form>
      </div>
      <button type="button" className="btn link" onClick={() => sfx.chime(0)} style={{ justifySelf: 'start' }}>Test the short tone</button>
      {msg && <p className={msg.kind === 'err' ? 'error-box' : 'notice'} role={msg.kind === 'err' ? 'alert' : 'status'}>{msg.text}</p>}
    </div>
  );
}
