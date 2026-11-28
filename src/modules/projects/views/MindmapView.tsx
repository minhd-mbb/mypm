import {
  Background,
  Controls,
  Handle,
  Position,
  ReactFlow,
  useReactFlow,
  ReactFlowProvider,
  type Edge,
  type Node,
  type NodeProps,
  type OnNodeDrag,
  type OnNodesChange,
} from '@xyflow/react';
import { Minus, Plus } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { AddButton } from '../components/AddButton';
import { rowTone, StatusIcon, StatusLegend, TypeBadge, UrgentFlag } from '../components/common';
import { FilterArea } from '../components/FilterArea';
import { formatShort } from '../../../shared/lib/dates';
import { canMove, subtreeIds, type Tree } from '../domain/tree';
import { TYPE_LABEL, parentTypeOf, type Computed } from '../domain/types';
import { useData } from '../store/data';
import { useTheme } from '../../../shared/theme';
import { useProjectRoute } from '../routing';
import { useProjectsUi } from '../store/ui';
import { OpenToButtons } from './OpenToButtons';
import { useOutline } from './useOutline';

const NODE_W = 240;
const NODE_H = 64;
const GAP_X = 70;
const GAP_Y = 14;
const ROOT_ID = '__root__';

type CardData = {
  item: Computed | null;
  open: boolean;
  onToggle: () => void;
  /** Đang được chọn làm cha mới khi kéo. */
  target: boolean;
  /** Số cấp con đang được phép hiện. */
  childCount: number;
  /** Không khớp bộ lọc, hiện làm cấp cha. */
  context: boolean;
  /** Đang lọc: mục khớp hiện rõ. */
  highlight: boolean;
};
type CardNode = Node<CardData, 'card'>;

function Card({ data }: NodeProps<CardNode>) {
  const { item, open, onToggle, target, childCount, context, highlight } = data;
  const hidden = '!size-1 !min-h-0 !min-w-0 !border-0 !bg-transparent';
  const tone = item && !context ? rowTone(item, highlight) : { row: '', name: context ? 'text-muted' : '' };
  return (
    <div
      className={`group relative flex flex-col justify-center gap-1 rounded-xl border bg-white px-3 dark:bg-slate-900 ${context ? 'border-dashed text-muted' : tone.row || 'shadow-sm'} ${
        target ? 'border-indigo-500 ring-4 ring-indigo-500/30' : 'border-slate-300 dark:border-slate-700'
      }`}
      style={{ width: NODE_W, height: NODE_H }}
    >
      <Handle type="target" position={Position.Left} className={hidden} isConnectable={false} />
      {item ? (
        <>
          <div className="flex items-center gap-1.5">
            <StatusIcon status={item.status} />
            <span className={`min-w-0 flex-1 truncate text-sm font-medium ${tone.name}`} title={item.name}>
              {item.name}
            </span>
            <UrgentFlag node={item} compact />
          </div>
          <div className="flex items-center gap-1.5 text-[11px] text-slate-500">
            <TypeBadge type={item.type} />
            <span className="tabular-nums">
              {formatShort(item.start)} – {formatShort(item.end)}
            </span>
          </div>
          <AddButton
            node={item}
            className="nodrag nopan absolute -top-3 -right-3 z-10 border border-line-strong bg-surface shadow-sm"
          />
          {childCount > 0 && (
            <button
              type="button"
              aria-label={open ? `Đóng nhánh ${item.name}` : `Mở nhánh ${item.name}`}
              className="nodrag nopan absolute top-1/2 -right-3 z-10 flex h-6 min-w-6 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border border-slate-300 bg-white px-1 text-[11px] font-semibold shadow-sm hover:bg-indigo-50 dark:border-slate-600 dark:bg-slate-800"
              onClick={(e) => {
                e.stopPropagation();
                onToggle();
              }}
            >
              {open ? <Minus className="size-3.5" /> : <><Plus className="size-3" />{childCount}</>}
            </button>
          )}
        </>
      ) : (
        <span className="text-center font-semibold">Tất cả dự án</span>
      )}
      <Handle type="source" position={Position.Right} className={hidden} isConnectable={false} />
    </div>
  );
}

const nodeTypes = { card: Card };

function Mindmap({ tree }: { tree: Tree }) {
  const items = useData((s) => s.items);
  const move = useData((s) => s.move);
  const { openDetail } = useProjectRoute();
  const dark = useTheme((s) => s.dark);
  const setExpanded = useProjectsUi((s) => s.setExpanded);
  const { roots, visibleRoots, childrenOf, isContext, isOpen, toggle, openTo, levels, empty, filtering } = useOutline(
    'mindmap',
    tree,
    'epic',
  );
  const filter = useProjectsUi((s) => s.filter);
  const { getIntersectingNodes, fitView } = useReactFlow<CardNode>();

  // Bố cục cây trái sang phải: nút lá xếp lần lượt, nút cha nằm giữa các con.
  const layout = (() => {
    const nodes: CardNode[] = [];
    const edges: Edge[] = [];
    let nextY = 0;
    const place = (id: string, depth: number, childIds: string[], item: Computed | null, open: boolean): number => {
      const ys = open
        ? childIds.map((childId) => {
            edges.push({ id: `${id}>${childId}`, source: id, target: childId });
            return placeItem(childId, depth + 1);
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
        draggable: !!item && item.type !== 'space' && item.id !== roots[0],
        data: {
          item,
          open,
          target: false,
          childCount: item ? childIds.length : 0,
          context: !!item && isContext(item.id),
          highlight: filtering,
          onToggle: () => item && toggle(item),
        },
      });
      return y;
    };
    function placeItem(id: string, depth: number): number {
      const item = tree.byId[id];
      const children = childrenOf(id);
      return place(id, depth, children, item, children.length > 0 && isOpen(item));
    }
    if (roots.length === 1) placeItem(roots[0], 0);
    else place(ROOT_ID, 0, visibleRoots, null, true);
    return { nodes, edges };
  })();

  // Chỉ dựng lại nút khi cấu trúc hoặc nội dung đổi, để không ngắt thao tác kéo.
  const signature = layout.nodes
    .map(
      (n) =>
        `${n.id}:${n.position.x},${n.position.y}:${n.data.open}:${n.data.childCount}:${n.data.context}:${n.data.highlight}:${JSON.stringify(n.data.item)}`,
    )
    .join('|');
  const [nodes, setNodes] = useState<CardNode[]>(layout.nodes);
  const layoutRef = useRef(layout);
  layoutRef.current = layout;
  useEffect(() => setNodes(layoutRef.current.nodes), [signature]);
  const edges = useMemo(() => layoutRef.current.edges, [signature]);

  // Đổi bộ lọc làm cây đổi hẳn: canh lại khung nhìn để các nút không nằm ngoài màn hình.
  const filtered = useRef(filter);
  useEffect(() => {
    if (filtered.current === filter) return;
    filtered.current = filter;
    const timer = setTimeout(() => fitView({ duration: 300, maxZoom: 1 }), 50);
    return () => clearTimeout(timer);
  }, [filter, fitView]);

  /** Vị trí lúc bắt đầu kéo của nút và con cháu đang hiện. */
  const dragStart = useRef<{ ids: Set<string>; positions: Record<string, { x: number; y: number }> } | null>(null);

  const onNodesChange: OnNodesChange<CardNode> = (changes) => setNodes((current) => changes.applyTo(current));

  const dropTarget = (node: CardNode) => {
    // Chọn cha hợp lệ gần tâm nút đang kéo nhất.
    const distance = (other: CardNode) =>
      Math.hypot(other.position.x - node.position.x, other.position.y - node.position.y);
    return getIntersectingNodes(node)
      .filter((other) => canMove(items, node.id, other.id))
      .sort((a, b) => distance(a) - distance(b))[0];
  };

  const onNodeDragStart: OnNodeDrag<CardNode> = (_, node) => {
    const ids = new Set(subtreeIds(tree, node.id));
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

  const onNodeDragStop: OnNodeDrag<CardNode> = (_, node) => {
    const target = dropTarget(node);
    dragStart.current = null;
    if (target) {
      setExpanded({ [`mindmap:${target.id}`]: true });
      move(node.id, target.id);
    }
    // Không có đích hợp lệ thì trả về chỗ cũ.
    setNodes(layoutRef.current.nodes);
  };

  const [hint] = useState(() => {
    const types = Array.from(new Set(Object.values(tree.byId).map((n) => n.type)));
    const sample = types.includes('task') ? 'task' : 'subtask';
    return `Kéo một nút thả lên ${TYPE_LABEL[parentTypeOf(sample)!]} khác để chuyển ${TYPE_LABEL[sample]} (tương tự cho các cấp khác).`;
  });

  return (
    <div className="flex h-full flex-col">
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 px-3 py-2">
        <OpenToButtons
          levels={levels}
          onPick={(level) => {
            openTo(level);
            setTimeout(() => fitView({ duration: 300 }), 50);
          }}
        />
        <StatusLegend />
      </div>
      <p className="hidden shrink-0 px-3 pb-2 text-xs text-slate-500 md:block">{hint}</p>
      <FilterArea empty={empty} className="border-t border-slate-200 dark:border-slate-800">
        <ReactFlow<CardNode>
          nodes={nodes}
          edges={edges}
          nodeTypes={nodeTypes}
          onNodesChange={onNodesChange}
          onNodeDragStart={onNodeDragStart}
          onNodeDrag={onNodeDrag}
          onNodeDragStop={onNodeDragStop}
          onNodeClick={(_, node) => node.id !== ROOT_ID && openDetail(node.id)}
          nodeDragThreshold={4}
          nodesConnectable={false}
          deleteKeyCode={null}
          forceColorMode={dark ? 'dark' : 'light'}
          minZoom={0.1}
          fitView
          fitViewOptions={{ maxZoom: 1 }}
          onlyRenderVisibleElements
        >
          <Background gap={24} />
          <Controls showInteractive={false} />
        </ReactFlow>
      </FilterArea>
    </div>
  );
}

export default function MindmapView({ tree }: { tree: Tree }) {
  return (
    <ReactFlowProvider>
      <Mindmap tree={tree} />
    </ReactFlowProvider>
  );
}
