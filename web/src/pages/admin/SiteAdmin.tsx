import { useEffect, useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api, ApiError } from '../../lib/api';
import { contrast } from '../../lib/contrast';
import type { Profile } from '../../lib/types';
import { ErrorState, Loading } from '../../components/ColdStart';
import { LinksEditor, PhotoEditor } from './SitePhotoAndLinks';
import { SectionsEditor, SoundTrackEditor } from './SiteSections';

type Form = {
  headingLine1: string;
  headingLine2: string;
  availability: string;
  profileName: string;
  headline: string;
  githubUrl: string;
  linkedinUrl: string;
  headlineScale: number;
  bodyPx: number;
  colorCanvas: string;
  colorText: string;
  colorMeta: string;
  colorAccent: string;
  soundEnabled: boolean;
};

// Design defaults (docs/lld/12-design-system.md §12.3). Shown in the pickers; an empty value means "use the default".
const DEFAULTS = { canvas: '#0a0a0a', text: '#f2f2f2', meta: '#808080', accent: '#ff3b00' };
const CANVASES = { dark: '#0A0A0A', light: '#F4F4F0' };
const COLOR_FIELDS: Array<{ key: 'colorCanvas' | 'colorText' | 'colorMeta' | 'colorAccent'; label: string; def: string }> = [
  { key: 'colorCanvas', label: 'Background', def: DEFAULTS.canvas },
  { key: 'colorText', label: 'Text', def: DEFAULTS.text },
  { key: 'colorMeta', label: 'Secondary text', def: DEFAULTS.meta },
  { key: 'colorAccent', label: 'Accent', def: DEFAULTS.accent },
];

export function SiteAdmin() {
  const qc = useQueryClient();
  const site = useQuery({ queryKey: ['admin-site'], queryFn: () => api<Profile>('/api/admin/site') });
  const [form, setForm] = useState<Form | null>(null);
  const [notice, setNotice] = useState<{ kind: 'ok' | 'err'; text: string; details?: string[] } | null>(null);

  useEffect(() => {
    if (site.data) {
      const t = site.data.theme;
      setForm({
        headingLine1: site.data.headingLine1,
        headingLine2: site.data.headingLine2,
        availability: site.data.availability,
        profileName: site.data.name,
        headline: site.data.headline,
        githubUrl: site.data.github ?? '',
        linkedinUrl: site.data.linkedin ?? '',
        headlineScale: t.headlineScale,
        bodyPx: t.bodyPx,
        colorCanvas: t.canvas ?? '',
        colorText: t.text ?? '',
        colorMeta: t.meta ?? '',
        colorAccent: t.accent ?? '',
        soundEnabled: site.data.soundEnabled,
      });
    }
  }, [site.data]);

  const save = useMutation({
    mutationFn: (f: Form) =>
      api<Profile>('/api/admin/site', {
        method: 'PUT',
        body: {
          headingLine1: f.headingLine1,
          headingLine2: f.headingLine2,
          availability: f.availability,
          profileName: f.profileName,
          headline: f.headline,
          githubUrl: f.githubUrl,
          linkedinUrl: f.linkedinUrl,
          headlineScale: f.headlineScale,
          bodyPx: f.bodyPx,
          colorCanvas: f.colorCanvas || null,
          colorText: f.colorText || null,
          colorMeta: f.colorMeta || null,
          colorAccent: f.colorAccent || null,
          soundEnabled: f.soundEnabled,
        },
      }),
    onSuccess: (saved) => {
      qc.setQueryData(['admin-site'], saved);
      qc.invalidateQueries({ queryKey: ['profile'] });
      setNotice({ kind: 'ok', text: 'Saved. The public site updates within a minute.' });
    },
    onError: (err) => {
      setNotice({
        kind: 'err',
        text: err instanceof ApiError ? err.message : 'Something went wrong.',
        details: err instanceof ApiError ? err.errors : undefined,
      });
    },
  });

  if (site.isPending) return <Loading pending label="Loading site text" />;
  if (site.isError) return <ErrorState message={(site.error as Error).message} onRetry={() => site.refetch()} />;
  if (!form) return null;

  const set = <K extends keyof Form>(key: K, value: Form[K]) => setForm((f) => (f ? { ...f, [key]: value } : f));
  const text = (key: keyof Form) => (e: React.ChangeEvent<HTMLInputElement>) => set(key, e.target.value as never);

  // Live readout: effective colours and their contrast against both design canvases.
  const effective = {
    canvas: form.colorCanvas || DEFAULTS.canvas,
    text: form.colorText || DEFAULTS.text,
    meta: form.colorMeta || DEFAULTS.meta,
    accent: form.colorAccent || DEFAULTS.accent,
  };
  const canvasesToCheck = form.colorCanvas ? [form.colorCanvas] : [CANVASES.dark, CANVASES.light];
  const ratios = (fg: string) => canvasesToCheck.map((bg) => contrast(fg, bg));
  const worst = (fg: string) => Math.min(...ratios(fg));

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    save.mutate(form);
  };

  return (
    <section style={{ paddingBottom: 48 }}>
      <h1 className="heading" style={{ padding: '24px 0 8px' }}>Site text &amp; style</h1>
      <p className="notice" style={{ padding: '0 0 16px' }}>Shown on the home page and in the header. Project text is edited on each project.</p>

      {notice && (
        <div className={notice.kind === 'err' ? 'error-box' : 'notice'} role={notice.kind === 'err' ? 'alert' : 'status'} style={{ marginBottom: 16 }}>
          <p style={{ margin: 0 }}>{notice.text}</p>
          {notice.details && notice.details.length > 0 && (
            <ul style={{ margin: '8px 0 0', paddingLeft: 18 }}>{notice.details.map((d) => <li key={d}>{d}</li>)}</ul>
          )}
        </div>
      )}

      <form onSubmit={onSubmit} className="form-grid" noValidate>
        <div className="form-section">
          <p className="mono" style={{ margin: 0 }}>01 // Headline</p>
          <label className="field"><span>Headline, line 1</span><input type="text" value={form.headingLine1} maxLength={120} onChange={text('headingLine1')} /></label>
          <label className="field"><span>Headline, line 2</span><input type="text" value={form.headingLine2} maxLength={120} onChange={text('headingLine2')} /></label>
          <label className="field"><span>Status line (above the headline)</span><input type="text" value={form.availability} maxLength={120} onChange={text('availability')} /></label>
        </div>

        <div className="form-section">
          <p className="mono" style={{ margin: 0 }}>02 // About</p>
          <label className="field"><span>Name</span><input type="text" value={form.profileName} maxLength={120} onChange={text('profileName')} /></label>
          <label className="field"><span>Short intro (under the headline)</span><input type="text" value={form.headline} maxLength={240} onChange={text('headline')} /></label>
        </div>

        <div className="form-section">
          <p className="mono" style={{ margin: 0 }}>03 // Links</p>
          <label className="field"><span>GitHub URL (https)</span><input type="url" value={form.githubUrl} onChange={text('githubUrl')} placeholder="https://github.com/you" /></label>
          <label className="field"><span>LinkedIn URL (https)</span><input type="url" value={form.linkedinUrl} onChange={text('linkedinUrl')} placeholder="https://www.linkedin.com/in/you" /></label>
        </div>

        <div className="form-section">
          <p className="mono" style={{ margin: 0 }}>04 // Size</p>
          <label className="field">
            <span>Headline size: {Math.round(form.headlineScale * 100)}%</span>
            <input type="range" min={0.6} max={1.4} step={0.05} value={form.headlineScale} onChange={(e) => set('headlineScale', Number(e.target.value))} />
          </label>
          <label className="field">
            <span>Body text size: {form.bodyPx}px</span>
            <input type="range" min={13} max={20} step={1} value={form.bodyPx} onChange={(e) => set('bodyPx', Number(e.target.value))} />
          </label>
        </div>

        <div className="form-section">
          <p className="mono" style={{ margin: 0 }}>05 // Colour</p>
          <p className="notice" style={{ padding: 0 }}>Leave a colour on default unless you need to change it. Text colours must keep 4.5:1 contrast on both the dark and light backgrounds.</p>
          {COLOR_FIELDS.map((c) => {
            const value = form[c.key] || c.def;
            const fg = effective[c.key === 'colorCanvas' ? 'canvas' : c.key === 'colorText' ? 'text' : c.key === 'colorMeta' ? 'meta' : 'accent'];
            const isText = c.key !== 'colorCanvas';
            const r = isText ? worst(fg) : null;
            return (
              <div key={c.key} className="row-actions" style={{ alignItems: 'flex-end' }}>
                <label className="field" style={{ flex: '0 0 auto' }}>
                  <span>{c.label}</span>
                  <input
                    type="color"
                    value={value}
                    onChange={(e) => set(c.key, e.target.value)}
                    style={{ width: 64, height: 44, padding: 2, border: '1px solid var(--line)', background: 'transparent' }}
                  />
                </label>
                <button type="button" className="btn" onClick={() => set(c.key, '')} disabled={!form[c.key]}>Default</button>
                {r !== null && (
                  <span className="mono" style={{ color: r >= 4.5 ? 'var(--meta)' : 'var(--signal)' }}>
                    contrast {r.toFixed(1)}:1 {r >= 4.5 ? 'pass' : 'too low'}
                  </span>
                )}
              </div>
            );
          })}
          <div>
            <button type="button" className="btn link" onClick={() => setForm((f) => (f ? { ...f, headlineScale: 1, bodyPx: 16, colorCanvas: '', colorText: '', colorMeta: '', colorAccent: '' } : f))}>
              Reset size and colour to design defaults
            </button>
          </div>
        </div>

        <div className="form-section">
          <p className="mono" style={{ margin: 0 }}>07 // Sound</p>
          <label className="row-actions" style={{ cursor: 'pointer' }}>
            <input type="checkbox" checked={form.soundEnabled} onChange={(e) => set('soundEnabled', e.target.checked)} />
            <span>Background instrument sounds. Off by default. Visitors can hear soft tones on hover, click, and when sections come into view.</span>
          </label>
        </div>

        <div className="form-section" aria-label="Preview">
          <p className="mono" style={{ margin: 0 }}>06 // Preview</p>
          <div style={{ background: effective.canvas, color: effective.text, border: '1px solid var(--line)', padding: 20 }}>
            <p className="mono" style={{ color: effective.meta, margin: 0 }}>{form.availability || 'Status line'}</p>
            <p style={{ fontSize: `calc(clamp(28px, 6vw, 56px) * ${form.headlineScale})`, letterSpacing: '-0.03em', lineHeight: 1, margin: '12px 0', fontWeight: 500 }}>
              {form.headingLine1 || 'Headline'} {form.headingLine2}
            </p>
            <p style={{ fontSize: form.bodyPx, color: effective.meta, margin: 0 }}>{form.headline}</p>
            <p style={{ margin: '12px 0 0', color: effective.accent, fontFamily: 'var(--font-mono)', fontSize: 12, letterSpacing: '0.08em', textTransform: 'uppercase' }}>
              01 // Accent sample
            </p>
          </div>
        </div>

        <div className="row-actions" style={{ position: 'sticky', bottom: 0, background: 'var(--canvas)', padding: '12px 0', borderTop: '1px solid var(--line)' }}>
          <button type="submit" className="btn primary" disabled={save.isPending}>{save.isPending ? 'Saving' : 'Save site text'}</button>
        </div>
      </form>

      <div className="form-grid" style={{ marginTop: 32 }}>
        <PhotoEditor photoUrl={site.data.photoUrl} photoAlt={site.data.photoAlt} />
        <LinksEditor />
        <SoundTrackEditor soundUrl={site.data.soundUrl} />
        <SectionsEditor sections={site.data.sections} />
      </div>
    </section>
  );
}
