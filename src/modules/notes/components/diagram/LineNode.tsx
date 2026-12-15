/** Đường thẳng rời: không gắn vào hình, kéo thân để dời, kéo từng đầu để đổi. */
import { NodeToolbar, Position, type Node, type NodeProps } from '@xyflow/react';
import { useId, type CSSProperties } from 'react';
import type { Diagram, Line, XY } from '../../domain/diagram';
import { patchLine, removeObject } from '../../domain/diagramOps';
import { inkOf } from './colors';
import { useDiagram } from './context';
import { LineActions } from './ObjectActions';
import { useDragPoint } from './useDragPoint';

export type LineFlowNode = Node<{ line: Line }, 'line'>;

/** Khung bao của đường, để đặt node: góc trên trái và cỡ (ít nhất 1). */
export const boxOf = ({ x1, y1, x2, y2 }: Line) => ({
  x: Math.min(x1, x2),
  y: Math.min(y1, y2),
  width: Math.max(Math.abs(x2 - x1), 1),
  height: Math.max(Math.abs(y2 - y1), 1),
});

const HIT = 14;
const ARROW = 10;

function Arrow({ id, color }: { id: string; color: string }) {
  return (
    <marker id={id} markerWidth={ARROW} markerHeight={ARROW} refX={ARROW - 1} refY={ARROW / 2} orient="auto-start-reverse" markerUnits="userSpaceOnUse">
      <path d={`M0,0 L${ARROW},${ARROW / 2} L0,${ARROW} z`} fill={color} />
    </marker>
  );
}

export function LineNode({ data: { line } }: NodeProps<LineFlowNode>) {
  const { data, editing, selected, commit, select } = useDiagram();
  const dragPoint = useDragPoint();
  const marker = useId();
  const box = boxOf(line);
  const [ax, ay, bx, by] = [line.x1 - box.x, line.y1 - box.y, line.x2 - box.x, line.y2 - box.y];
  const stroke = inkOf(line.color);
  const picked = editing && selected === line.id;
  const heads: [string, number, number, (base: Diagram, to: XY) => Diagram][] = [
    ['Kéo đầu đầu', ax, ay, (base, to) => patchLine(base, line.id, { x1: to.x, y1: to.y })],
    ['Kéo đầu cuối', bx, by, (base, to) => patchLine(base, line.id, { x2: to.x, y2: to.y })],
  ];
  const ends = heads.map(([label, x, y, change]) => (
    <button
      key={label}
      type="button"
      aria-label={label}
      className="nodrag nopan pointer-events-auto absolute size-3 -translate-x-1/2 -translate-y-1/2 cursor-move touch-none rounded-full border border-ink bg-focus"
      style={{ left: x, top: y }}
      {...dragPoint(change)}
    />
  ));

  return (
    <div data-line style={{ width: box.width, height: box.height, '--ink': stroke } as CSSProperties}>
      <svg width={box.width} height={box.height} className="absolute overflow-visible" style={{ stroke: 'var(--ink)' }}>
        <defs>
          <Arrow id={marker} color="var(--ink)" />
        </defs>
        <line
          x1={ax}
          y1={ay}
          x2={bx}
          y2={by}
          strokeWidth={2}
          markerStart={line.ends === 'start' || line.ends === 'both' ? `url(#${marker})` : undefined}
          markerEnd={line.ends === 'end' || line.ends === 'both' ? `url(#${marker})` : undefined}
        />
        {/* Vùng bấm rộng hơn nét; chỉ nét mới nhận chuột, phần còn lại của khung bao không che hình khác. */}
        <line x1={ax} y1={ay} x2={bx} y2={by} strokeWidth={HIT} stroke="transparent" className="pointer-events-auto" style={{ pointerEvents: 'stroke' }} />
      </svg>
      {picked && ends}
      <NodeToolbar isVisible={picked} position={Position.Top} offset={12}>
        <LineActions
          line={line}
          onPatch={(patch) => commit(patchLine(data, line.id, patch))}
          onRemove={() => {
            commit(removeObject(data, line.id));
            select(null);
          }}
        />
      </NodeToolbar>
    </div>
  );
}
