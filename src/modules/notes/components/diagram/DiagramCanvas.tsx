/**
 * Vùng vẽ của một biểu đồ (React Flow), tải riêng khi note có biểu đồ. Dữ liệu là của khung: mọi thay đổi đi qua
 * `onChange`, mỗi lần một bước hoàn tác.
 *
 * Không tự bù CSS zoom của ứng dụng: `shared/styles/index.css` đã đặt `.react-flow { zoom: 1 / mức zoom }` cho mọi vùng
 * React Flow; bù thêm ở đây làm điểm nối lệch (đo ở 125%: lệch 29 px khi bù thêm, 0 px khi không).
 */
import {
  ConnectionMode,
  MarkerType,
  ReactFlow,
  ReactFlowProvider,
  useReactFlow,
  type EdgeTypes,
  type NodeTypes,
  type OnNodesChange,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { useCallback, useEffect, useRef, useState, type CSSProperties, type MutableRefObject, type PointerEvent } from 'react';
import type { Diagram, Point, XY } from '../../domain/diagram';
import { addLine, addLink, moveLine, moveShape, moveText } from '../../domain/diagramOps';
import { inkOf } from './colors';
import { DiagramContext, type DiagramContextValue } from './context';
import { boxOf, LineNode, type LineFlowNode } from './LineNode';
import { LinkEdge, type LinkFlowEdge } from './LinkEdge';
import { ShapeNode, type ShapeFlowNode } from './ShapeNode';
import { TextBoxNode, type TextBoxFlowNode } from './TextBoxNode';
import { viewFor, ZOOM } from './view';

export interface DiagramCanvasProps {
  data: Diagram;
  /** Chiều cao đang hiện (toàn màn hình thì khác `data.height`); không ghi vào dữ liệu. Mặc định `data.height`. */
  viewHeight?: number;
  editing: boolean;
  tool: 'select' | 'line';
  selected: string | null;
  resizing: boolean;
  /** Đổi giá trị thì đưa hình về vừa khung. */
  fitSignal: number;
  /** Mỗi lần có giá trị mới (`n` tăng) thì phóng, thu hoặc về 100% các hình trong khung; chỉ là cách nhìn, không ghi dữ liệu. */
  zoom: { op: 'in' | 'out' | 'reset'; n: number } | null;
  /** Báo mức zoom hiện tại sau mỗi lần đổi (do nút zoom hoặc do tự vừa khung). */
  onZoom?: (zoom: number) => void;
  /** Vùng vẽ gán hàm trả về tâm phần đang thấy, để đặt hình mới. */
  centerRef: MutableRefObject<() => XY>;
  /** Một bước hoàn tác. */
  onChange: (next: Diagram) => void;
  onSelect: (id: string | null) => void;
  onResizing: (on: boolean) => void;
  onToolDone: () => void;
}

const nodeTypes: NodeTypes = { shape: ShapeNode, line: LineNode, text: TextBoxNode };
type FlowNode = ShapeFlowNode | LineFlowNode | TextBoxFlowNode;
const MIN_DRAW = 10;
const edgeTypes: EdgeTypes = { link: LinkEdge };
const GRID: [number, number] = [10, 10];

/** Nền trong suốt để thấy nền khung; một số theme tô nền React Flow bằng màu trang. */
const TRANSPARENT = { '--xy-background-color': 'transparent' } as CSSProperties;

export default function DiagramCanvas(props: DiagramCanvasProps) {
  return (
    <ReactFlowProvider>
      <Canvas {...props} />
    </ReactFlowProvider>
  );
}

function Canvas({ data, viewHeight, editing, tool, selected, resizing, fitSignal, zoom, onZoom, centerRef, onChange, onSelect, onResizing, onToolDone }: DiagramCanvasProps) {
  const [typing, setTyping] = useState<string | null>(null);
  const [preview, setPreview] = useState<Diagram | null>(null);
  const height = viewHeight ?? data.height;
  // Hết chế độ sửa thì bỏ ô gõ chữ đang mở, để lần sửa sau không tự mở lại.
  useEffect(() => {
    if (!editing) setTyping(null);
  }, [editing]);
  // Đang kéo đổi cỡ thì vẽ theo bản xem trước.
  const drawn = preview ?? data;
  const context: DiagramContextValue = {
    data,
    editing,
    selected,
    resizing,
    typing,
    commit: onChange,
    select: onSelect,
    setResizing: onResizing,
    setTyping,
    preview: setPreview,
  };
  const edges: LinkFlowEdge[] = data.links.map(({ id, from, to, ends, color }) => {
    const marker = { type: MarkerType.ArrowClosed, color: inkOf(color), width: 18, height: 18 };
    return {
      id,
      type: 'link',
      source: from.shape,
      sourceHandle: from.point,
      target: to.shape,
      targetHandle: to.point,
      selected: id === selected,
      markerStart: ends === 'start' || ends === 'both' ? marker : undefined,
      markerEnd: ends === 'end' || ends === 'both' ? marker : undefined,
      data: {},
    };
  });
  const root = useRef<HTMLDivElement>(null);
  const flow = useReactFlow();

  const build = (): FlowNode[] => [
    // Đường rời nằm dưới hình.
    ...drawn.lines.map((line): LineFlowNode => {
      const { x, y, width, height } = boxOf(line);
      return {
        id: line.id,
        type: 'line',
        position: { x, y },
        width,
        height,
        // Chỉ nét của đường nhận chuột, xem `LineNode`.
        className: '!pointer-events-none',
        selected: line.id === selected,
        data: { line },
      };
    }),
    // Ô chữ nằm dưới hình để không che hình khi chồng lên nhau; cao theo chữ nên chỉ đặt chiều rộng.
    ...(drawn.texts ?? []).map((box): TextBoxFlowNode => ({
      id: box.id,
      type: 'text',
      position: { x: box.x, y: box.y },
      width: box.w,
      selected: box.id === selected,
      data: { box },
    })),
    ...drawn.shapes.map((shape): ShapeFlowNode => ({
      id: shape.id,
      type: 'shape',
      position: { x: shape.x, y: shape.y },
      width: shape.w,
      height: shape.h,
      selected: shape.id === selected,
      data: { shape },
    })),
  ];
  // React Flow ghi kích thước đo được vào node, nên giữ node cũ và chỉ đè phần lấy từ dữ liệu.
  const [nodes, setNodes] = useState(build);
  useEffect(
    () =>
      setNodes((old) => {
        const kept = new Map(old.map((node) => [node.id, node]));
        return build().map((node) => ({ ...kept.get(node.id), ...node }));
      }),
    [drawn, selected],
  );
  const changed: OnNodesChange<FlowNode> = (changes) => setNodes((all) => changes.applyTo(all));

  const latest = useRef({ data, editing, height, onZoom });
  latest.current = { data, editing, height, onZoom };
  const zoomNow = useRef(1);
  const fit = useCallback(() => {
    const width = root.current?.clientWidth;
    if (!width) return;
    const view = viewFor(latest.current.data, width, latest.current.height);
    void flow.setViewport(view);
    zoomNow.current = view.zoom;
    latest.current.onZoom?.(view.zoom);
  }, [flow]);

  // Nút zoom: đi theo mức zoom đang ghi nhớ (không đọc lại từ React Flow vì nó cập nhật chậm hơn).
  useEffect(() => {
    if (!zoom) return;
    const now = zoomNow.current;
    const next = zoom.op === 'reset' ? 1 : zoom.op === 'in' ? Math.min(ZOOM.max, now * ZOOM.step) : Math.max(ZOOM.min, now / ZOOM.step);
    zoomNow.current = next;
    void flow.zoomTo(next);
    latest.current.onZoom?.(next);
  }, [zoom, flow]);

  // Đang xem thì luôn thấy cả hình; đang sửa thì giữ nguyên góc nhìn, chỉ đổi khi được yêu cầu.
  useEffect(() => {
    if (!editing) fit();
  }, [data, editing, fit]);
  useEffect(() => fit(), [fitSignal, fit]);
  useEffect(() => {
    if (typeof ResizeObserver === 'undefined' || !root.current) return;
    const observer = new ResizeObserver(() => {
      if (!latest.current.editing) fit();
    });
    observer.observe(root.current);
    return () => observer.disconnect();
  }, [fit]);

  useEffect(() => {
    centerRef.current = () => {
      const box = root.current!.getBoundingClientRect();
      return flow.screenToFlowPosition({ x: box.left + box.width / 2, y: box.top + box.height / 2 }, { snapToGrid: false });
    };
  }, [centerRef, flow]);

  return (
    <div ref={root} style={{ height }}>
      <DiagramContext value={context}>
      <ReactFlow
        nodes={nodes}
        edges={edges}
        nodeTypes={nodeTypes}
        edgeTypes={edgeTypes}
        isValidConnection={(connection) => connection.source !== connection.target}
        onConnect={({ source, sourceHandle, target, targetHandle }) => {
          const made = addLink(data, { shape: source, point: sourceHandle as Point }, { shape: target, point: targetHandle as Point });
          if (!made) return;
          onChange(made.diagram);
          onSelect(made.id);
        }}
        onEdgeClick={(_, edge) => onSelect(edge.id)}
        onEdgeDoubleClick={(_, edge) => {
          if (editing) setTyping(edge.id);
        }}
        onNodesChange={changed}
        onInit={fit}
        connectionMode={ConnectionMode.Loose}
        defaultViewport={{ x: 0, y: 0, zoom: 1 }}
        minZoom={0.05}
        maxZoom={4}
        nodesDraggable={editing}
        nodesConnectable={editing}
        elementsSelectable={editing}
        style={TRANSPARENT}
        nodesFocusable={editing}
        // Mũi tên dời hình đang chọn nhưng không qua lúc thả chuột nên không được ghi.
        disableKeyboardA11y
        selectNodesOnDrag={false}
        panOnDrag={editing && tool === 'select'}
        zoomOnScroll={false}
        zoomOnPinch={false}
        zoomOnDoubleClick={false}
        preventScrolling={false}
        deleteKeyCode={null}
        selectionKeyCode={null}
        multiSelectionKeyCode={null}
        snapToGrid
        snapGrid={GRID}
        onNodeClick={(_, node) => onSelect(node.id)}
        onNodeDoubleClick={(_, node) => {
          if (editing && (node.type === 'shape' || node.type === 'text')) setTyping(node.id);
        }}
        onNodeDragStart={(_, node) => onSelect(node.id)}
        onNodeDragStop={(_, node) => {
          const text = data.texts?.find((t) => t.id === node.id);
          if (text) {
            if (text.x !== node.position.x || text.y !== node.position.y) onChange(moveText(data, node.id, node.position.x, node.position.y));
            return;
          }
          const shape = data.shapes.find((s) => s.id === node.id);
          if (shape && (shape.x !== node.position.x || shape.y !== node.position.y))
            return onChange(moveShape(data, node.id, node.position.x, node.position.y));
          const line = data.lines.find((l) => l.id === node.id);
          if (!line) return;
          const box = boxOf(line);
          if (box.x !== node.position.x || box.y !== node.position.y) onChange(moveLine(data, node.id, node.position.x - box.x, node.position.y - box.y));
        }}
        onPaneClick={() => {
          onSelect(null);
          onResizing(false);
        }}
      />
      {editing && tool === 'line' && (
        <DrawPad
          toFlow={(event) => flow.screenToFlowPosition({ x: event.clientX, y: event.clientY }, { snapToGrid: true })}
          onDraw={(a, b) => {
            const made = addLine(data, a, b);
            if (made) {
              onChange(made.diagram);
              onSelect(made.id);
            }
            onToolDone();
          }}
        />
      )}
      </DiagramContext>
    </div>
  );
}

/** Tấm trong suốt phủ vùng vẽ khi chọn công cụ đường thẳng: kéo để vẽ. */
function DrawPad({ toFlow, onDraw }: { toFlow: (event: PointerEvent) => XY; onDraw: (a: XY, b: XY) => void }) {
  const [drag, setDrag] = useState<{ a: XY; at: XY; from: { x: number; y: number } } | null>(null);
  const local = (event: PointerEvent) => {
    const box = event.currentTarget.getBoundingClientRect();
    return { x: event.clientX - box.left, y: event.clientY - box.top };
  };
  return (
    <div
      data-draw-line
      className="absolute inset-0 z-10 cursor-crosshair touch-none"
      onPointerDown={(event) => {
        if (event.button !== 0) return;
        event.preventDefault();
        event.currentTarget.setPointerCapture?.(event.pointerId);
        setDrag({ a: toFlow(event), at: local(event), from: local(event) });
      }}
      onPointerMove={(event) => drag && setDrag({ ...drag, at: local(event) })}
      onPointerUp={(event) => {
        if (!drag) return;
        const b = toFlow(event);
        setDrag(null);
        onDraw(drag.a, Math.hypot(b.x - drag.a.x, b.y - drag.a.y) < MIN_DRAW ? drag.a : b);
      }}
      onPointerCancel={() => setDrag(null)}
    >
      {drag && (
        <svg className="pointer-events-none size-full" style={{ stroke: 'var(--color-border-focus)' }}>
          <line x1={drag.from.x} y1={drag.from.y} x2={drag.at.x} y2={drag.at.y} strokeWidth={2} strokeDasharray="4 3" />
        </svg>
      )}
    </div>
  );
}
