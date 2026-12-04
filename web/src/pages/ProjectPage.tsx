import { Suspense } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { api, ApiError } from '../lib/api';
import { imageUrl, indexNumber, resolveHero, topologyCount, formatDate } from '../lib/format';
import type { LensMode, ProjectDetail } from '../lib/types';
import { AccordionSection } from '../components/Accordion';
import { Markdown } from '../components/Markdown';
import { PayloadInspector } from '../components/PayloadInspector';
import { Loading, ErrorState } from '../components/ColdStart';
import { TopologyViewer } from '../components/Topology';
import { NotFoundPage } from './NotFoundPage';

export function ProjectPage() {
  const { slug = '' } = useParams();
  const [params, setParams] = useSearchParams();
  const project = useQuery({
    queryKey: ['project', slug],
    queryFn: () => api<ProjectDetail>(`/api/v1/projects/${encodeURIComponent(slug)}`),
    retry: (count, err) => !(err instanceof ApiError && err.status === 404) && count < 2,
  });

  if (project.isPending) return <Loading pending label="Loading project" />;
  if (project.isError) {
    if (project.error instanceof ApiError && project.error.status === 404) return <NotFoundPage />;
    return <ErrorState message={(project.error as Error).message} onRetry={() => project.refetch()} />;
  }

  const p = project.data;
  const lens: LensMode = (params.get('lens')?.toUpperCase() === 'ARCHITECT' ? 'ARCHITECT' : params.get('lens') ? 'EXECUTIVE' : p.defaultLens) as LensMode;
  const setLens = (next: LensMode) => {
    const q = new URLSearchParams(params);
    q.set('lens', next.toLowerCase());
    setParams(q, { replace: true });
  };

  const hero = resolveHero(p, topologyCount(p.topology));
  const hasArchitect = !!(p.architect.markdown || p.architect.adrs?.length || p.architect.concurrency || p.architect.caching || p.architect.schemaHighlights?.length);
  const showLensToggle = hasArchitect;
  const activeLens: LensMode = showLensToggle ? lens : 'EXECUTIVE';

  let n = 0;
  const next = () => ++n;

  return (
    <article>
      <nav aria-label="Breadcrumb" style={{ padding: '16px 0 8px' }}>
        <Link className="mono" to="/">← Index</Link>
      </nav>

      <header className="hairline-bottom" style={{ padding: '8px 0 24px' }}>
        <p className="mono" style={{ margin: 0 }}>
          {indexNumber(Math.max(0, p.sortOrder - 1))}{p.startedOn && ` · ${formatDate(p.startedOn)}`}
        </p>
        <h1 className="display" style={{ fontSize: 'clamp(40px, 7vw, 96px)', marginTop: 12 }}>{p.title}</h1>
        <p className="lead muted" style={{ marginTop: 16 }}>{p.summary}</p>
        <div className="tag-strip" style={{ marginTop: 16 }}>
          {p.tags.map((t) => <span key={t.slug} className="mono-tag">{t.name}</span>)}
        </div>
      </header>

      <div className="split">
        <aside className="hero-pane" aria-label="Project visual">
          {hero === 'SCREENSHOT' && p.cover && (
            <figure style={{ margin: 0 }}>
              <div className="hero-frame">
                <img
                  src={imageUrl(p.cover.url, 'w_1200,f_auto,q_auto')}
                  srcSet={[400, 800, 1200].map((w) => `${imageUrl(p.cover!.url, `w_${w},f_auto,q_auto`)} ${w}w`).join(', ')}
                  sizes="(max-width: 1023px) 100vw, 40vw"
                  width={p.cover.width}
                  height={p.cover.height}
                  alt={p.cover.alt}
                  fetchPriority="high"
                />
              </div>
              {p.cover.alt && <figcaption className="hero-caption">{p.cover.alt}</figcaption>}
            </figure>
          )}
          {hero === 'TOPOLOGY' && (
            <figure style={{ margin: 0 }}>
              <TopologyViewer topology={p.topology} />
              <figcaption className="hero-caption">System topology</figcaption>
            </figure>
          )}
          {hero === 'NONE' && <p className="notice">No visual yet</p>}

          <dl style={{ margin: '24px 0 0', display: 'grid', gap: 12 }}>
            {p.links.length > 0 && (
              <div>
                <dt className="mono">Links</dt>
                <dd style={{ margin: '6px 0 0', display: 'grid', gap: 6 }}>
                  {p.links.map((l) => (
                    <a key={l.url} href={l.url} target="_blank" rel="noopener noreferrer">
                      {l.label || l.kind} ↗
                    </a>
                  ))}
                </dd>
              </div>
            )}
          </dl>
        </aside>

        <div className="inspector">
          {showLensToggle && (
            <div className="lens-bar" role="group" aria-label="Lens">
              <div className="group">
                <button type="button" className="text-toggle" aria-pressed={activeLens === 'EXECUTIVE'} onClick={() => setLens('EXECUTIVE')}>Executive</button>
                <button type="button" className="text-toggle" aria-pressed={activeLens === 'ARCHITECT'} onClick={() => setLens('ARCHITECT')}>Architect</button>
              </div>
            </div>
          )}

          <AccordionSection id="overview" index={next()} title="Overview" defaultOpen>
            <div key={activeLens} className="lens-panel">
            {activeLens === 'EXECUTIVE' ? (
              <>
                {p.executive.headline && <p className="lead" style={{ marginBottom: 12 }}>{p.executive.headline}</p>}
                {p.executive.metrics && p.executive.metrics.length > 0 && (
                  <div className="metrics">
                    {p.executive.metrics.map((m) => (
                      <div key={m.label}><span className="mono">{m.label}</span><strong>{m.value}</strong></div>
                    ))}
                  </div>
                )}
                {p.executive.businessImpact && p.executive.businessImpact.length > 0 && (
                  <ul style={{ paddingLeft: 18 }}>
                    {p.executive.businessImpact.map((b) => <li key={b}>{b}</li>)}
                  </ul>
                )}
                {p.executive.markdown && <Markdown>{p.executive.markdown}</Markdown>}
              </>
            ) : (
              p.architect.markdown ? <Markdown>{p.architect.markdown}</Markdown> : <p className="muted">No architecture overview.</p>
            )}
            </div>
          </AccordionSection>

          {activeLens === 'ARCHITECT' && (p.architect.adrs?.length ?? 0) > 0 && (
            <AccordionSection id="decisions" index={next()} title="Decisions (ADR)">
              {p.architect.adrs!.map((a) => (
                <div key={a.id} className="adr">
                  <p className="mono" style={{ margin: 0 }}>{a.id} · {a.status}</p>
                  <h4>{a.title}</h4>
                  <dl>
                    <div><dt>Context</dt><dd>{a.context}</dd></div>
                    <div><dt>Decision</dt><dd>{a.decision}</dd></div>
                    <div><dt>Consequences</dt><dd>{a.consequences}</dd></div>
                  </dl>
                </div>
              ))}
            </AccordionSection>
          )}

          {activeLens === 'ARCHITECT' && (p.architect.schemaHighlights?.length || p.architect.concurrency) && (
            <AccordionSection id="schema" index={next()} title="Schema & concurrency">
              {p.architect.schemaHighlights && p.architect.schemaHighlights.length > 0 && (
                <table className="table-simple" style={{ marginBottom: 16 }}>
                  <thead><tr><th>Table</th><th>Note</th></tr></thead>
                  <tbody>
                    {p.architect.schemaHighlights.map((s) => <tr key={s.table}><td className="mono" data-label="Table">{s.table}</td><td data-label="Note">{s.note}</td></tr>)}
                  </tbody>
                </table>
              )}
              {p.architect.concurrency && <p>{p.architect.concurrency}</p>}
            </AccordionSection>
          )}

          {activeLens === 'ARCHITECT' && p.architect.caching && (
            <AccordionSection id="caching" index={next()} title="Caching">
              <p>{p.architect.caching}</p>
            </AccordionSection>
          )}

          {activeLens === 'ARCHITECT' && (p.architect.payloadExamples?.length ?? 0) > 0 && (
            <AccordionSection id="payload" index={next()} title="Payload inspector">
              <PayloadInspector examples={p.architect.payloadExamples!} />
            </AccordionSection>
          )}

          {p.topology.nodes.length >= 2 && hero !== 'TOPOLOGY' && (
            <AccordionSection id="topology" index={next()} title="System topology">
              <Suspense fallback={<p className="notice">Loading diagram</p>}>
                <TopologyViewer topology={p.topology} />
              </Suspense>
            </AccordionSection>
          )}

          <p className="mono" style={{ marginTop: 24 }}>Updated {formatDate(p.updatedAt)}</p>
        </div>
      </div>
    </article>
  );
}

