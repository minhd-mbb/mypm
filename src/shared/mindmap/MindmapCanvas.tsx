/** Khung vẽ mindmap dùng chung: bố cục cây, chuyển động, kéo thả, toàn màn hình. Không biết gì về dữ liệu của module. */
import {
  Background,
  Controls,
  Handle,
  Position,
  ReactFlow,
  ReactFlowProvider,
  useReactFlow,
  type Edge,
  type Node,
  type NodeProps,
  type OnNodeDrag,
  type OnNodesChange,
} from '@xyflow/react';
import { useEffect, useRef, useState, type ComponentType, type ReactNode } from 'react';
import { useFullView } from '../lib/fullView';
import { columnDrop, placeAmong, sameList } from '../lib/order';
import { useIsDark } from '../theme';
import { FooterNotice } from '../ui/FooterNotice';
import { LocateFixed, Maximize2, Minimize2 } from '../ui/icons';
import { ToolbarButton } from '../ui/ToolbarButton';
import { Tooltip } from '../ui/Tooltip';
import { MOTION_MS } from './mindmapMotion';
import { readableViewport } from './readableViewport';
import { useMindmapMotion } from './useMindmapMotion';

export const NODE_W = 240;
export const NODE_H = 64;
const GAP_X = 70;
const GAP_Y = 14;
/** Gốc ảo khi có nhiều gốc. */
export const ROOT_ID = '__root__';

export interface MindState {
  id: string;
  open: boolean;
  /** Số con đang được phép hiện. */
  childCount: number;
  selected: boolean;
  /** Đang được chọn làm cha mới khi kéo. */
  target: boolean;
}

export interface MindmapCanvasProps<T> {
  /** Một phần tử: là gốc; nhiều: dựng gốc ảo `ROOT_ID`. */
  roots: string[];
  childrenOf: (id: string) => string[];
  isOpen: (id: string) => boolean;
  /** Nội dung node; gọi cả với `ROOT_ID`. */
  content: (id: string) => T;
  /** Đổi thì node được dựng lại. */
  contentKey: (id: string) => string;
  card: ComponentType<{ state: MindState; content: T }>;
  selected: string | null;
  onNodeClick: (id: string) => void;
  /** `seq` đổi thì đưa node vào giữa khung. */
  focus: { id: string; seq: number } | null;
  /** Đổi thì canh lại khung nhìn sau chuyển động. */
  fitSeq: number;
  draggable: (id: string) => boolean;
  subtreeOf: (id: string) => string[];
  parentOf: (id: string) => string | null;
  /** Gồm cả con bị lọc ẩn. */
  allChildrenOf: (id: string) => string[];
  canDrop: (id: string, targetId: string) => boolean;
  /** Node gốc cũng nhận thả (`targetId` là `ROOT_ID`). */
  rootDroppable?: boolean;
  onDrop: (id: string, targetId: string) => void;
  canReorder: (id: string) => boolean;
  onReorder: (ids: string[]) => void;
  /** Không có thì nút Căn node bị khóa. */
  onLocate?: () => void;
  /** Đang mở bảng: Esc thuộc về bảng, không thoát toàn màn hình. */
  panelOpen: boolean;
  /** Đứng trước nút Căn node và Toàn màn hình. */
  toolbar?: ReactNode;
  aside?: ReactNode;
  hint?: string;
  area?: (flow: ReactNode) => ReactNode;
}

type CardData = {
  open: boolean;
  childCount: number;
  selected: boolean;
  target: boolean;
  key: string;
  card: ComponentType<{ state: MindState; content: any }>;
  content: unknown;
};
type CardNode = Node<CardData, 'card'>;

function Card({ id, data }: NodeProps<CardNode>) {
  const hidden = '!size-1 !min-h-0 !min-w-0 !border-0 !bg-transparent';
  const { open, childCount, selected, target, card: Body, content } = data;
  return (
    <>
      <Handle type="target" position={Position.Left} className={hidden} isConnectable={false} />
      <Body state={{ id, open, childCount, selected, target }} content={content} />
      <Handle type="source" position={Position.Right} className={hidden} isConnectable={false} />
    </>
  );
}

const nodeTypes = { card: Card };

function Canvas<T>(props: MindmapCanvasProps<T>) {
  const { roots, childrenOf, isOpen, contentKey, selected, focus, fitSeq, panelOpen } = props;
  const dark = useIsDark();
  const { getIntersectingNodes, fitView, setCenter, setViewport } = useReactFlow<CardNode>();
  const flowRef = useRef<HTMLDivElement>(null);
  const [full, setFull] = useState(false);
  useFullView(full);
  useEffect(() => {
    if (!full || panelOpen) return;
    // Bảng, hộp thoại, ô nhập đã xử lý Esc thì không thoát toàn màn hình.
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && !e.defaultPrevented && setFull(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [full, panelOpen]);

  // Bố cục cây trái sang phải: nút lá xếp lần lượt, nút cha nằm giữa các con.
  const layout = (() => {
    const nodes: CardNode[] = [];
    const edges: Edge[] = [];
    let nextY = 0;
    const place = (id: string, depth: number, childIds: string[], open: boolean): number => {
      const ys = open
        ? childIds.map((childId) => {
            edges.push({ id: `${id}>${childId}`, source: id, target: childId });
            return placeNode(childId, depth + 1);
          })
        : [];
      let y: number;
      if (ys.length) y = (ys[0] + ys[ys.length - 1]) / 2;
      else {
        y = nextY;
        nextY += NODE_H + GAP_Y;
      }
      nodes.push({
        id,
        type: 'card',
        position: { x: depth * (NODE_W + GAP_X), y },
        width: NODE_W,
        height: NODE_H,
        draggable: id !== ROOT_ID && props.draggable(id),
        data: {
          open,
          childCount: id === ROOT_ID ? 0 : childIds.length,
          selected: selected === id,
          target: false,
          key: contentKey(id),
          card: props.card,
          content: props.content(id),
        },
      });
      return y;
    };
    function placeNode(id: string, depth: number): number {
      const children = childrenOf(id);
      return place(id, depth, children, children.length > 0 && isOpen(id));
    }
    if (roots.length === 1) placeNode(roots[0], 0);
    else place(ROOT_ID, 0, roots, true);
    return { nodes, edges };
  })();

  // Chỉ dựng lại nút khi cấu trúc hoặc nội dung đổi (`contentKey`), để không ngắt thao tác kéo.
  const signature = layout.nodes
    .map(({ id, position, draggable, data: { open, childCount, selected, key } }) =>
      `${id}:${position.x},${position.y}:${draggable}:${open}:${childCount}:${selected}:${key}`)
    .join('|');
  const { nodes, edges, setNodes } = useMindmapMotion(layout, signature);
  const layoutRef = useRef(layout);
  layoutRef.current = layout;

  /** Node cần đưa vào giữa khung; chờ tới khi nó có trong bố cục. */
  const centerOn = useRef<string | null>(null);
  useEffect(() => {
    centerOn.current = focus?.id ?? null;
  }, [focus?.seq]);
  useEffect(() => {
    const node = layoutRef.current.nodes.find((n) => n.id === centerOn.current);
    centerOn.current = null;
    if (!node) return;
    void setCenter(node.position.x + NODE_W / 2, node.position.y + NODE_H / 2, { zoom: 1, duration: 300 });
  }, [focus?.seq, signature, setCenter]);

  /** Canh khung nhìn lúc mở: không thu nhỏ quá mức đọc được (nút khớp màn hình vẫn thu hết cả cây). */
  const fitReadable = (duration: number) => {
    const { clientWidth: width = 0, clientHeight: height = 0 } = flowRef.current ?? {};
    // Khung chưa đo được (ví dụ đang ẩn): để React Flow tự canh.
    const view = width && height ? readableViewport(layoutRef.current.nodes, { width, height }, { width: NODE_W, height: NODE_H }) : null;
    if (view) void setViewport(view, { duration });
    else void fitView({ duration, maxZoom: 1 });
  };

  // Cây đổi hẳn (bộ lọc, mở đến): canh lại khung nhìn để các nút không nằm ngoài màn hình.
  const fitted = useRef(fitSeq);
  useEffect(() => {
    if (fitted.current === fitSeq) return;
    fitted.current = fitSeq;
    const timer = setTimeout(() => fitReadable(300), MOTION_MS + 50);
    return () => clearTimeout(timer);
  }, [fitSeq, fitView]);

  /** Vị trí lúc bắt đầu kéo của nút và con cháu đang hiện. */
  const dragStart = useRef<{ ids: Set<string>; positions: Record<string, { x: number; y: number }> } | null>(null);

  const onNodesChange: OnNodesChange<CardNode> = (changes) => setNodes((current) => changes.applyTo(current));

  const dropTarget = (node: CardNode) => {
    // Chọn cha hợp lệ gần tâm nút đang kéo nhất.
    const distance = (other: CardNode) =>
      Math.hypot(other.position.x - node.position.x, other.position.y - node.position.y);
    return getIntersectingNodes(node)
      .filter((other) => (props.rootDroppable || other.id !== ROOT_ID) && props.canDrop(node.id, other.id))
      .sort((a, b) => distance(a) - distance(b))[0];
  };

  const onNodeDragStart: OnNodeDrag<CardNode> = (_, node) => {
    const ids = new Set(props.subtreeOf(node.id));
    dragStart.current = {
      ids,
      positions: Object.fromEntries(layout.nodes.filter((n) => ids.has(n.id)).map((n) => [n.id, n.position])),
    };
  };

  const onNodeDrag: OnNodeDrag<CardNode> = (_, node) => {
    const start = dragStart.current;
    if (!start) return;
    const dx = node.position.x - start.positions[node.id].x;
    const dy = node.position.y - start.positions[node.id].y;
    const targetId = dropTarget(node)?.id;
    setNodes((current) =>
      current.map((n) => {
        // Con cháu đi theo nút đang kéo.
        if (n.id !== node.id && start.ids.has(n.id)) {
          const p = start.positions[n.id];
          return { ...n, position: { x: p.x + dx, y: p.y + dy } };
        }
        const target = n.id === targetId;
        return n.data.target === target ? n : { ...n, data: { ...n.data, target } };
      }),
    );
  };

  /** Thả không trúng cha nào: đổi thứ tự giữa các node cùng cha theo vị trí dọc. */
  const reorderByPosition = (node: CardNode, originX: number) => {
    const parentId = props.parentOf(node.id);
    if (!parentId) return;
    const siblings = childrenOf(parentId);
    const centers = siblings
      .filter((id) => id !== node.id)
      .flatMap((id) => {
        const placed = layoutRef.current.nodes.find((n) => n.id === id);
        return placed ? [{ id, y: placed.position.y + NODE_H / 2 }] : [];
      });
    const slot = columnDrop(centers, node.position.y + NODE_H / 2, node.position.x - originX, NODE_W);
    if (slot === undefined) return;
    const all = props.allChildrenOf(parentId);
    const next = placeAmong(all, siblings, node.id, slot);
    if (!sameList(next, all)) props.onReorder(next);
  };

  const onNodeDragStop: OnNodeDrag<CardNode> = (_, node) => {
    const target = dropTarget(node);
    const origin = dragStart.current?.positions[node.id];
    dragStart.current = null;
    if (target) props.onDrop(node.id, target.id);
    else if (origin && props.canReorder(node.id)) reorderByPosition(node, origin.x);
    // Không có đích hợp lệ thì trả về chỗ cũ.
    setNodes(layoutRef.current.nodes);
  };

  const flow = (
    <ReactFlow<CardNode>
      ref={flowRef}
      nodes={nodes}
      edges={edges}
      nodeTypes={nodeTypes}
      onNodesChange={onNodesChange}
      onNodeDragStart={onNodeDragStart}
      onNodeDrag={onNodeDrag}
      onNodeDragStop={onNodeDragStop}
      onNodeClick={(_, node) => node.id !== ROOT_ID && props.onNodeClick(node.id)}
      nodeDragThreshold={4}
      nodesConnectable={false}
      deleteKeyCode={null}
      forceColorMode={dark ? 'dark' : 'light'}
      minZoom={0.1}
      onInit={() => fitReadable(0)}
      onlyRenderVisibleElements
    >
      <Background gap={24} />
      <Controls showInteractive={false} />
    </ReactFlow>
  );

  return (
    // Toàn màn hình phủ kín cửa sổ nhưng vẫn dưới bảng chi tiết, hộp thoại, thông báo và tooltip.
      <div data-fullscreen={full} className={`flex flex-col ${full ? 'fixed inset-0 z-45 bg-page' : 'h-full'}`}>
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 px-3 py-2">
          <div className="flex flex-wrap items-center gap-2">
            {props.toolbar}
            <Tooltip content="Căn node đang chọn">
              <ToolbarButton
                aria-label="Căn node"
                icon={<LocateFixed className="size-3.5" aria-hidden />}
                disabled={!props.onLocate}
                onClick={props.onLocate}
              />
            </Tooltip>
            <Tooltip content={full ? 'Thoát toàn màn hình' : 'Toàn màn hình'}>
              <ToolbarButton
                aria-label={full ? 'Thoát toàn màn hình' : 'Toàn màn hình'}
                icon={full ? <Minimize2 className="size-3.5" aria-hidden /> : <Maximize2 className="size-3.5" aria-hidden />}
                onClick={() => setFull(!full)}
              />
            </Tooltip>
            {/* Thanh trạng thái bị che khi toàn màn hình nên thông báo hiện ở đây. */}
            {full && <FooterNotice />}
          </div>
          {props.aside}
        </div>
        {props.hint && <p className="hidden shrink-0 px-3 pb-2 text-xs text-muted md:block">{props.hint}</p>}
        {props.area ? props.area(flow) : <div className="min-h-0 flex-1">{flow}</div>}
    </div>
  );
}

export function MindmapCanvas<T>(props: MindmapCanvasProps<T>) {
  return (
    <ReactFlowProvider>
      <Canvas {...props} />
    </ReactFlowProvider>
  );
}
