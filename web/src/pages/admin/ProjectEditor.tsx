import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api, ApiError } from '../../lib/api';
import type { ImageAdmin, LinkDto, ProjectDetail } from '../../lib/types';
import { ErrorState, Loading } from '../../components/ColdStart';

type Form = {
  title: string;
  slug: string;
  summary: string;
  featured: boolean;
  heroMode: 'AUTO' | 'SCREENSHOT' | 'TOPOLOGY';
  defaultLens: 'EXECUTIVE' | 'ARCHITECT';
  startedOn: string;
  completedOn: string;
  tags: string;
  links: string;
  executive: string;
  architect: string;
  topology: string;
  coverImageId: string;
  galleryImageIds: string[];
};

const EMPTY_TOPOLOGY = '{\n  "schemaVersion": 1,\n  "nodes": [],\n  "edges": []\n}';
const EMPTY_OBJECT = '{}';
const LINK_KINDS = ['LIVE_DEMO', 'GITHUB', 'DOCS', 'OTHER'];

function slugify(s: string) {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

function fromDetail(p: ProjectDetail): Form {
  return {
    title: p.title,
    slug: p.slug,
    summary: p.summary,
    featured: p.featured,
    heroMode: p.heroMode,
    defaultLens: p.defaultLens,
    startedOn: p.startedOn ?? '',
    completedOn: p.completedOn ?? '',
    tags: p.tags.map((t) => t.name).join(', '),
    links: p.links.map((l) => `${l.kind} | ${l.label ?? ''} | ${l.url}`).join('\n'),
    executive: JSON.stringify(p.executive ?? {}, null, 2),
    architect: JSON.stringify(p.architect ?? {}, null, 2),
    topology: JSON.stringify(p.topology ?? { schemaVersion: 1, nodes: [], edges: [] }, null, 2),
    coverImageId: p.cover?.id ?? '',
    galleryImageIds: p.gallery.map((g) => g.id),
  };
}

const BLANK: Form = {
  title: '', slug: '', summary: '', featured: false, heroMode: 'AUTO', defaultLens: 'EXECUTIVE',
  startedOn: '', completedOn: '', tags: '', links: '', executive: EMPTY_OBJECT, architect: EMPTY_OBJECT,
  topology: EMPTY_TOPOLOGY, coverImageId: '', galleryImageIds: [],
};

function parseJson(label: string, text: string): { ok: true; value: unknown } | { ok: false; error: string } {
  try {
    return { ok: true, value: JSON.parse(text) };
  } catch (e) {
    return { ok: false, error: `${label} is not valid JSON: ${(e as Error).message}` };
  }
}

function parseLinks(text: string): { ok: true; value: LinkDto[] } | { ok: false; error: string } {
  const out: LinkDto[] = [];
  const lines = text.split('\n').map((l) => l.trim()).filter(Boolean);
  for (const line of lines) {
    const [kindRaw, labelRaw = '', urlRaw = ''] = line.split('|').map((s) => s.trim());
    const kind = (kindRaw ?? '').toUpperCase();
    if (!LINK_KINDS.includes(kind)) return { ok: false, error: `Link kind must be one of ${LINK_KINDS.join(', ')}: "${line}"` };
    if (!urlRaw.startsWith('https://')) return { ok: false, error: `Links must start with https://: "${line}"` };
    out.push({ kind: kind as LinkDto['kind'], label: labelRaw || null, url: urlRaw });
  }
  return { ok: true, value: out };
}

export function ProjectEditor() {
  const { id } = useParams();
  const isNew = !id;
  const navigate = useNavigate();
  const qc = useQueryClient();

  const detail = useQuery({
    queryKey: ['admin-project', id],
    queryFn: () => api<ProjectDetail>(`/api/admin/projects/${id}`),
    enabled: !isNew,
  });
  const images = useQuery({ queryKey: ['admin-images'], queryFn: () => api<ImageAdmin[]>('/api/admin/images') });

  const [form, setForm] = useState<Form>(BLANK);
  const [version, setVersion] = useState<number | null>(null);
  const [status, setStatus] = useState<string>('DRAFT');
  const [notice, setNotice] = useState<{ kind: 'ok' | 'err'; text: string; details?: string[] } | null>(null);
  const [dirty, setDirty] = useState(false);

  useEffect(() => {
    if (detail.data) {
      setForm(fromDetail(detail.data));
      setVersion(detail.data.version);
      setStatus(detail.data.status);
      setDirty(false);
    }
  }, [detail.data]);

  // Warn before leaving with unsaved changes.
  useEffect(() => {
    if (!dirty) return;
    const onBefore = (e: BeforeUnloadEvent) => { e.preventDefault(); };
    window.addEventListener('beforeunload', onBefore);
    return () => window.removeEventListener('beforeunload', onBefore);
  }, [dirty]);

  const set = <K extends keyof Form>(key: K, value: Form[K]) => {
    setForm((f) => ({ ...f, [key]: value }));
    setDirty(true);
  };

  const payload = useMemo(() => {
    const exec = parseJson('Executive content', form.executive);
    const arch = parseJson('Architect content', form.architect);
    const topo = parseJson('Topology', form.topology);
    const links = parseLinks(form.links);
    const firstError = [exec, arch, topo, links].find((r) => !r.ok);
    if (firstError && !firstError.ok) return { ok: false as const, error: firstError.error };
    return {
      ok: true as const,
      body: {
        title: form.title.trim(),
        slug: form.slug.trim(),
        summary: form.summary.trim(),
        featured: form.featured,
        heroMode: form.heroMode,
        defaultLens: form.defaultLens,
        startedOn: form.startedOn || null,
        completedOn: form.completedOn || null,
        tags: form.tags.split(',').map((t) => t.trim()).filter(Boolean),
        links: (links as { ok: true; value: LinkDto[] }).value,
        executive: (exec as { ok: true; value: unknown }).value,
        architect: (arch as { ok: true; value: unknown }).value,
        topology: (topo as { ok: true; value: unknown }).value,
        coverImageId: form.coverImageId || null,
        galleryImageIds: form.galleryImageIds,
      },
    };
  }, [form]);

  const onSaved = (saved: ProjectDetail) => {
    setVersion(saved.version);
    setStatus(saved.status);
    setDirty(false);
    qc.invalidateQueries({ queryKey: ['admin-projects'] });
    qc.invalidateQueries({ queryKey: ['projects'] });
    qc.setQueryData(['admin-project', saved.id], saved);
  };

  const showError = (err: unknown) => {
    if (err instanceof ApiError) {
      setNotice({ kind: 'err', text: err.message, details: err.errors });
    } else {
      setNotice({ kind: 'err', text: 'Something went wrong.' });
    }
  };

  const save = useMutation({
    mutationFn: async () => {
      if (!payload.ok) throw new ApiError(0, payload.error);
      if (isNew) return api<ProjectDetail>('/api/admin/projects', { method: 'POST', body: payload.body });
      return api<ProjectDetail>(`/api/admin/projects/${id}`, { method: 'PUT', body: payload.body, ifMatch: version ?? 0 });
    },
    onSuccess: (saved) => {
      onSaved(saved);
      setNotice({ kind: 'ok', text: `Saved. Version ${saved.version}.` });
      if (isNew) navigate(`/admin/projects/${saved.id}`, { replace: true });
    },
    onError: showError,
  });

  const publish = useMutation({
    mutationFn: (publishNow: boolean) => api<ProjectDetail>(`/api/admin/projects/${id}/${publishNow ? 'publish' : 'unpublish'}`, { method: 'POST' }),
    onSuccess: (saved) => {
      onSaved(saved);
      setNotice({ kind: 'ok', text: saved.status === 'PUBLISHED' ? 'Published. The public site updates within a minute.' : 'Unpublished.' });
    },
    onError: showError,
  });

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!payload.ok) {
      setNotice({ kind: 'err', text: payload.error });
      return;
    }
    save.mutate();
  };

  if (!isNew && detail.isPending) return <Loading pending label="Loading project" />;
  if (!isNew && detail.isError) return <ErrorState message={(detail.error as Error).message} onRetry={() => detail.refetch()} />;

  const imageOptions = images.data ?? [];

  return (
    <section style={{ paddingBottom: 48 }}>
      <div className="row-actions" style={{ justifyContent: 'space-between', padding: '24px 0 8px' }}>
        <Link className="mono" to="/admin">← Projects</Link>
        <span className="mono">{isNew ? 'New draft' : `${status} · v${version ?? 0}`}{dirty ? ' · unsaved' : ''}</span>
      </div>
      <h1 className="heading" style={{ marginBottom: 16 }}>{isNew ? 'New project' : form.title || 'Untitled'}</h1>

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
          <p className="mono" style={{ margin: 0 }}>01 // Basics</p>
          <label className="field">
            <span>Title</span>
            <input type="text" value={form.title} maxLength={200} required onChange={(e) => {
              const title = e.target.value;
              setForm((f) => ({ ...f, title, slug: isNew && (!f.slug || f.slug === slugify(f.title)) ? slugify(title) : f.slug }));
              setDirty(true);
            }} />
          </label>
          <label className="field">
            <span>Slug (URL)</span>
            <input type="text" value={form.slug} maxLength={120} onChange={(e) => set('slug', e.target.value)} />
          </label>
          <label className="field">
            <span>Summary (one line, shown in the index)</span>
            <input type="text" value={form.summary} maxLength={400} onChange={(e) => set('summary', e.target.value)} />
          </label>
          <div className="row-actions">
            <label className="row-actions"><input type="checkbox" checked={form.featured} onChange={(e) => set('featured', e.target.checked)} /> <span>Featured</span></label>
          </div>
          <div style={{ display: 'grid', gap: 16, gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))' }}>
            <label className="field"><span>Started</span><input type="date" value={form.startedOn} onChange={(e) => set('startedOn', e.target.value)} /></label>
            <label className="field"><span>Completed</span><input type="date" value={form.completedOn} onChange={(e) => set('completedOn', e.target.value)} /></label>
          </div>
        </div>

        <div className="form-section">
          <p className="mono" style={{ margin: 0 }}>02 // Display</p>
          <div style={{ display: 'grid', gap: 16, gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))' }}>
            <label className="field">
              <span>Hero</span>
              <select value={form.heroMode} onChange={(e) => set('heroMode', e.target.value as Form['heroMode'])}>
                <option value="AUTO">Auto (screenshot if present, else topology)</option>
                <option value="SCREENSHOT">Screenshot</option>
                <option value="TOPOLOGY">Topology</option>
              </select>
            </label>
            <label className="field">
              <span>Default lens</span>
              <select value={form.defaultLens} onChange={(e) => set('defaultLens', e.target.value as Form['defaultLens'])}>
                <option value="EXECUTIVE">Executive</option>
                <option value="ARCHITECT">Architect</option>
              </select>
            </label>
          </div>
          <label className="field">
            <span>Tech tags (comma separated)</span>
            <input type="text" value={form.tags} onChange={(e) => set('tags', e.target.value)} placeholder="Java, Spring Boot, PostgreSQL" />
          </label>
          <label className="field">
            <span>Links (one per line: KIND | label | https url)</span>
            <textarea value={form.links} onChange={(e) => set('links', e.target.value)} placeholder="GITHUB | Source | https://github.com/you/project" />
          </label>
        </div>

        <div className="form-section">
          <p className="mono" style={{ margin: 0 }}>03 // Images</p>
          <label className="field">
            <span>Cover image</span>
            <select value={form.coverImageId} onChange={(e) => set('coverImageId', e.target.value)}>
              <option value="">None (topology becomes the hero)</option>
              {imageOptions.map((i) => <option key={i.id} value={i.id}>{i.altText || i.url.split('/').pop()}</option>)}
            </select>
          </label>
          <fieldset style={{ border: 0, padding: 0, margin: 0 }}>
            <legend className="mono" style={{ marginBottom: 8 }}>Gallery</legend>
            <div className="row-actions">
              {imageOptions.map((i) => (
                <label key={i.id} className="row-actions mono">
                  <input
                    type="checkbox"
                    checked={form.galleryImageIds.includes(i.id)}
                    onChange={(e) => set('galleryImageIds', e.target.checked ? [...form.galleryImageIds, i.id] : form.galleryImageIds.filter((x) => x !== i.id))}
                  />
                  {i.altText || i.id.slice(0, 8)}
                </label>
              ))}
            </div>
          </fieldset>
          {imageOptions.length === 0 && <p className="notice">No images yet. Add some on the Images page.</p>}
        </div>

        <div className="form-section">
          <p className="mono" style={{ margin: 0 }}>04 // Content</p>
          <label className="field">
            <span>Executive view (JSON: headline, businessImpact, metrics, markdown)</span>
            <textarea value={form.executive} onChange={(e) => set('executive', e.target.value)} rows={10} spellCheck={false} />
          </label>
          <label className="field">
            <span>Architect view (JSON: markdown, adrs, schemaHighlights, concurrency, caching, payloadExamples)</span>
            <textarea value={form.architect} onChange={(e) => set('architect', e.target.value)} rows={14} spellCheck={false} />
          </label>
        </div>

        <div className="form-section">
          <p className="mono" style={{ margin: 0 }}>05 // Topology</p>
          <label className="field">
            <span>Nodes and edges (JSON). Up to 40 nodes and 80 edges.</span>
            <textarea value={form.topology} onChange={(e) => set('topology', e.target.value)} rows={14} spellCheck={false} />
          </label>
        </div>

        <div className="row-actions" style={{ position: 'sticky', bottom: 0, background: 'var(--canvas)', padding: '12px 0', borderTop: '1px solid var(--line)' }}>
          <button type="submit" className="btn primary" disabled={save.isPending}>{save.isPending ? 'Saving' : 'Save'}</button>
          {!isNew && (
            <button type="button" className="btn" onClick={() => publish.mutate(status !== 'PUBLISHED')} disabled={publish.isPending || dirty}>
              {status === 'PUBLISHED' ? 'Unpublish' : 'Publish'}
            </button>
          )}
          {dirty && !isNew && <span className="mono">Save before publishing</span>}
        </div>
      </form>
    </section>
  );
}
