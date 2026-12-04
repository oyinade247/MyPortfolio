import { useMemo } from 'react';
import { Background, BackgroundVariant, MarkerType, ReactFlow, type Edge, type Node, type NodeProps } from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import type { Topology } from '../lib/types';
import { indexNumber } from '../lib/format';

type MonoData = { label: string; type: string; index: number };

function MonoNode(props: NodeProps) {
  const d = props.data as unknown as MonoData;
  return (
    <div className="mono-node">
      <span className="idx">{indexNumber(d.index)}</span>
      <span className="name">{d.label}</span>
      <span className="kind">{d.type}</span>
    </div>
  );
}

const nodeTypes = { mono: MonoNode };
const ASYNC = new Set(['AMQP', 'WS', 'KAFKA']);

export default function TopologyCanvas({
  topology,
  selectedId,
  onSelect,
}: {
  topology: Topology;
  selectedId: string | null;
  onSelect: (id: string) => void;
}) {
  const nodes = useMemo<Node[]>(
    () =>
      topology.nodes.map((n, i) => ({
        id: n.id,
        type: 'mono',
        position: n.position,
        data: { label: n.label, type: n.type, index: i } satisfies MonoData,
        selected: n.id === selectedId,
        selectable: true,
      })),
    [topology, selectedId],
  );

  const edges = useMemo<Edge[]>(
    () =>
      topology.edges.map((e) => {
        const dashed = e.protocol ? ASYNC.has(e.protocol.toUpperCase()) : false;
        return {
          id: e.id,
          source: e.source,
          target: e.target,
          label: [e.protocol, e.label].filter(Boolean).join(' · ') || undefined,
          markerEnd: { type: MarkerType.ArrowClosed, width: 14, height: 14, color: 'var(--meta)' },
          className: dashed ? 'dashed' : undefined,
        };
      }),
    [topology],
  );

  return (
    <ReactFlow
      nodes={nodes}
      edges={edges}
      nodeTypes={nodeTypes}
      fitView
      fitViewOptions={{ padding: 0.2 }}
      nodesDraggable={false}
      nodesConnectable={false}
      elementsSelectable
      onNodeClick={(_, node) => onSelect(node.id)}
      minZoom={0.5}
      maxZoom={1.5}
      proOptions={{ hideAttribution: true }}
    >
      <Background variant={BackgroundVariant.Lines} color="var(--line)" gap={32} />
    </ReactFlow>
  );
}
