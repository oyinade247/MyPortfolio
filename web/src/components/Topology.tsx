import { lazy, Suspense, useMemo, useState } from 'react';
import { useMediaQuery } from '../lib/hooks';
import type { Topology, TopoNode } from '../lib/types';
import { indexNumber } from '../lib/format';

const TopologyCanvas = lazy(() => import('./TopologyCanvas'));

/** Narrow screens get a numbered text list as the hero (docs §12.9). The list is also the screen-reader alternative. */
export function TopologyViewer({ topology }: { topology: Topology }) {
  const isNarrow = useMediaQuery('(max-width: 767px)');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const selected = useMemo(() => topology.nodes.find((n) => n.id === selectedId) ?? null, [topology, selectedId]);

  return (
    <div>
      {isNarrow ? (
        <TopologyList topology={topology} />
      ) : (
        <div className="topology-figure" role="region" aria-label="System topology diagram">
          <Suspense fallback={<p className="notice" style={{ padding: 16 }}>Loading diagram</p>}>
            <TopologyCanvas topology={topology} selectedId={selectedId} onSelect={setSelectedId} />
          </Suspense>
        </div>
      )}
      <div className="sr-only">
        <TopologyList topology={topology} />
      </div>
      {selected && !isNarrow && <NodeDetail node={selected} index={topology.nodes.indexOf(selected)} />}
    </div>
  );
}

function NodeDetail({ node, index }: { node: TopoNode; index: number }) {
  return (
    <div style={{ borderBottom: '1px solid var(--line)', padding: '12px 0' }} aria-live="polite">
      <p className="mono" style={{ margin: 0 }}>{indexNumber(index)} {node.type}</p>
      <h4 style={{ margin: '4px 0', fontWeight: 500 }}>{node.label}</h4>
      {node.data?.description && <p className="muted" style={{ margin: 0 }}>{node.data.description}</p>}
      {node.data?.tech && node.data.tech.length > 0 && (
        <div className="tag-strip" style={{ marginTop: 8 }}>
          {node.data.tech.map((t) => <span key={t} className="mono-tag">{t}</span>)}
        </div>
      )}
    </div>
  );
}

export function TopologyList({ topology }: { topology: Topology }) {
  const labelOf = (id: string) => topology.nodes.find((n) => n.id === id)?.label ?? id;
  return (
    <ol className="topo-list">
      {topology.nodes.map((n, i) => (
        <li key={n.id}>
          <span className="idx">{indexNumber(i)} {n.type}</span>
          <strong style={{ fontWeight: 500 }}>{n.label}</strong>
          {n.data?.description && <span className="muted">{n.data.description}</span>}
          {topology.edges
            .filter((e) => e.source === n.id)
            .map((e) => (
              <span key={e.id} className="mono" style={{ fontSize: 11 }}>
                → {labelOf(e.target)}{e.protocol ? ` · ${e.protocol}` : ''}{e.label ? ` · ${e.label}` : ''}
              </span>
            ))}
        </li>
      ))}
    </ol>
  );
}
