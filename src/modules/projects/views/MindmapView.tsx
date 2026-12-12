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
import { LocateFixed, Maximize2, Minimize2 } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { StatusLegend } from '../components/common';
import { FilterArea } from '../components/FilterArea';
import { MindCard, NODE_H, NODE_W, type MindCardData } from '../components/MindCard';
import { NodeSearch } from '../components/NodeSearch';
import { Button } from '../../../shared/ui/Button';
import { FooterNotice } from '../../../shared/ui/FooterNotice';
import { Tooltip } from '../../../shared/ui/Tooltip';
import { floatMessage } from '../../../shared/lib/floatMessage';
import { isFiltering, matchesFilter } from '../domain/filter';
import { columnDrop, placeAmong, sameList } from '../domain/order';
import { quickChild } from '../domain/quick';
import { buildTree, canMove, pathTo, subtreeIds, type Tree } from '../domain/tree';
import { depthOf, TYPE_LABEL, TYPES, parentTypeOf, type Computed } from '../domain/types';
import { useData } from '../store/data';
import { useRightsOf, useRole } from '../store/rights';
import { newId } from '../store/newId';
import { useIsDark } from '../../../shared/theme';
import { useProjectRoute } from '../routing';
import { useProjectsUi } from '../store/ui';
import { MOTION_MS } from './mindmapMotion';
import { OpenToButtons } from './OpenToButtons';
import { useMindmapMotion } from './useMindmapMotion';
import { useOutline } from './useOutline';

const GAP_X = 70;
const GAP_Y = 14;
const ROOT_ID = '__root__';

type CardNode = Node<MindCardData, 'card'>;

function Card({ data }: NodeProps<CardNode>) {
  const hidden = '!size-1 !min-h-0 !min-w-0 !border-0 !bg-transparent';
  return (
    <>
      <Handle type="target" position={Position.Left} className={hidden} isConnectable={false} />
      <MindCard data={data} />
      <Handle type="source" position={Position.Right} className={hidden} isConnectable={false} />
    </>
  );
}

const nodeTypes = { card: Card };

function Mindmap({ tree }: { tree: Tree }) {
  const items = useData((s) => s.items);
  const move = useData((s) => s.move);
  const { openDetail, itemId, newParentId } = useProjectRoute();
  const dark = useIsDark();
  const setExpanded = useProjectsUi((s) => s.setExpanded);
  const reorder = useData((s) => s.reorder);
  const { roots, visibleRoots, childrenOf, isContext, isOpen, toggle, openTo, levels, empty, filtering } = useOutline(
    'mindmap',
    tree,
    'epic',
  );
  const filter = useProjectsUi((s) => s.filter);
  const { getIntersectingNodes, fitView, setCenter } = useReactFlow<CardNode>();
  const create = useData((s) => s.create);
  const rights = useRightsOf();
  const role = useRole();
  /** Node vừa bấm, vừa tạo hoặc vừa tìm. */
  const [selected, setSelected] = useState<string | null>(null);
  /** Các mục đang chờ tạo cấp dưới. */
  const [busy, setBusy] = useState<string[]>([]);
  const waiting = useRef(new Set<string>());
  // Tạo lại sau lỗi dùng đúng mã cũ, nên database không tạo trùng nếu lần trước thật ra đã nhận.
  const retryIds = useRef<Record<string, string>>({});

  const add = async (parentId: string) => {
    if (waiting.current.has(parentId)) return;
    const input = quickChild(tree.byId[parentId], (retryIds.current[parentId] ??= newId()));
    if (!input) return;
    waiting.current.add(parentId);
    setBusy([...waiting.current]);
    const result = await create(input);
    waiting.current.delete(parentId);
    setBusy([...waiting.current]);
    if (!result.ok) {
      floatMessage.show({ content: result.error, highlight: 'error', timeout: 5 });
      return;
    }
    delete retryIds.current[parentId];
    // Mở nhánh cha và đưa node mới vào giữa khung.
    reveal(input.id);
    const current = useProjectsUi.getState().filter;
    const node = buildTree(useData.getState().items).byId[input.id];
    if (isFiltering(current) && !matchesFilter(node, current)) {
      floatMessage.show({ content: `Đã thêm ${TYPE_LABEL[node.type]} “${node.name}”, đang bị bộ lọc ẩn`, highlight: 'warning', timeout: 5 });
    }
  };
  // Node chỉ dựng lại khi nội dung đổi, nên gọi qua ref để luôn dùng dữ liệu mới nhất.
  const addRef = useRef(add);
  addRef.current = add;

  const toggleRef = useRef((_: string) => {});
  toggleRef.current = (id) => toggle(tree.byId[id]);

  // Bảng chi tiết phụ thuộc URL hiện tại nên cũng gọi qua ref.
  const detailRef = useRef((_: string) => {});
  detailRef.current = (id) => {
    setSelected(id);
    openDetail(id);
  };
  /** Bấm vào node: mở hoặc đóng cấp ngay dưới, kể cả sâu hơn mức ở "Mở đến". */
  const toggleBranch = (id: string) => {
    setSelected(id);
    if (childrenOf(id).length > 0) toggle(tree.byId[id]);
  };

  /** Node cần đưa vào giữa khung sau lần dựng kế tiếp. */
  const [centerOn, setCenterOn] = useState<string | null>(null);
  /** Mở các cấp trên, đánh dấu chọn và đưa node vào giữa. */
  const reveal = (id: string) => {
    // Đọc từ store: mục vừa tạo chưa có trong `tree` của lần dựng này.
    const above = pathTo(useData.getState().items, id).slice(0, -1);
    setExpanded(Object.fromEntries(above.map((p) => [`mindmap:${p.id}`, true])));
    setSelected(id);
    setCenterOn(id);
  };
  /** Các mục đang được phép hiện trong phạm vi và bộ lọc, kể cả ở nhánh đóng. */
  const collect = (id: string): string[] => [id, ...childrenOf(id).flatMap(collect)];

  const [full, setFull] = useState(false);
  const panelOpen = !!itemId || !!newParentId;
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
          onToggle: () => item && toggleRef.current(item.id),
          onAdd: () => item && void addRef.current(item.id),
          busy: busy.includes(id),
          selected: selected === id,
          onSelect: () => setSelected(id),
          onDetail: () => detailRef.current(id),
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

  /** Cấp sâu nhất đang hiện, để làm sáng nút "Mở đến" tương ứng. */
  const shownLevel = TYPES[Math.max(0, ...layout.nodes.map((n) => (n.data.item ? depthOf(n.data.item.type) : 0)))];

  // Chỉ dựng lại nút khi cấu trúc hoặc nội dung đổi, để không ngắt thao tác kéo.
  const signature = layout.nodes
    .map(
      (n) =>
        `${n.id}:${n.position.x},${n.position.y}:${n.data.open}:${n.data.childCount}:${n.data.context}:${n.data.highlight}:${n.data.busy}:${n.data.selected}:${JSON.stringify(n.data.item)}`,
    )
    .join('|');
  const { nodes, edges, setNodes } = useMindmapMotion(layout, signature);
  const layoutRef = useRef(layout);
  layoutRef.current = layout;

  useEffect(() => {
    if (!centerOn) return;
    const node = layoutRef.current.nodes.find((n) => n.id === centerOn);
    if (node) void setCenter(node.position.x + NODE_W / 2, node.position.y + NODE_H / 2, { zoom: 1, duration: 300 });
    setCenterOn(null);
  }, [centerOn, signature, setCenter]);

  // Đổi bộ lọc làm cây đổi hẳn: canh lại khung nhìn để các nút không nằm ngoài màn hình.
  const filtered = useRef(filter);
  useEffect(() => {
    if (filtered.current === filter) return;
    filtered.current = filter;
    const timer = setTimeout(() => fitView({ duration: 300, maxZoom: 1 }), MOTION_MS + 50);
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
      .filter((other) => canMove(items, node.id, other.id) && rights(node.id).remove && rights(other.id).add)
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

  /** Thả không trúng cha nào: đổi thứ tự giữa các node cùng cha theo vị trí dọc. */
  const reorderByPosition = (node: CardNode, originX: number) => {
    const parentId = tree.byId[node.id]?.parentId;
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
    const full = tree.byId[parentId].childIds;
    const next = placeAmong(full, siblings, node.id, slot);
    if (!sameList(next, full)) reorder(next);
  };

  const onNodeDragStop: OnNodeDrag<CardNode> = (_, node) => {
    const target = dropTarget(node);
    const origin = dragStart.current?.positions[node.id];
    dragStart.current = null;
    if (target) {
      setExpanded({ [`mindmap:${target.id}`]: true });
      move(node.id, target.id);
    } else if (origin && rights(node.id).edit) {
      reorderByPosition(node, origin.x);
    }
    // Không có đích hợp lệ thì trả về chỗ cũ.
    setNodes(layoutRef.current.nodes);
  };

  const [hint] = useState(() => {
    const types = Array.from(new Set(Object.values(tree.byId).map((n) => n.type)));
    const sample = types.includes('task') ? 'task' : 'subtask';
    return `Kéo một nút thả lên ${TYPE_LABEL[parentTypeOf(sample)!]} khác để chuyển ${TYPE_LABEL[sample]} (tương tự cho các cấp khác); thả vào khoảng giữa các nút cùng cha để đổi thứ tự.`;
  });

  return (
    // Toàn màn hình phủ kín cửa sổ nhưng vẫn dưới bảng chi tiết, hộp thoại, thông báo và tooltip.
    <div data-fullscreen={full} className={`flex flex-col ${full ? 'fixed inset-0 z-45 bg-page' : 'h-full'}`}>
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 px-3 py-2">
        <div className="flex flex-wrap items-center gap-2">
          <OpenToButtons
            levels={levels}
            active={shownLevel}
            onPick={(level) => {
              openTo(level);
              setTimeout(() => fitView({ duration: 300 }), MOTION_MS + 50);
            }}
          />
          <NodeSearch tree={tree} ids={visibleRoots.flatMap(collect)} onPick={reveal} />
          <Tooltip content="Căn node đang chọn">
            <Button
              variant="icon"
              size="sm"
              aria-label="Căn node"
              disabled={!selected || !tree.byId[selected]}
              onClick={() => selected && reveal(selected)}
            >
              <LocateFixed className="size-4" aria-hidden />
            </Button>
          </Tooltip>
          <Tooltip content={full ? 'Thoát toàn màn hình' : 'Toàn màn hình'}>
            <Button
              variant="icon"
              size="sm"
              aria-label={full ? 'Thoát toàn màn hình' : 'Toàn màn hình'}
              onClick={() => setFull(!full)}
            >
              {full ? <Minimize2 className="size-4" aria-hidden /> : <Maximize2 className="size-4" aria-hidden />}
            </Button>
          </Tooltip>
          {/* Thanh trạng thái bị che khi toàn màn hình nên thông báo hiện ở đây. */}
          {full && <FooterNotice />}
        </div>
        <StatusLegend />
      </div>
      <p className="hidden shrink-0 px-3 pb-2 text-xs text-slate-500 md:block">
        {role === 'viewer' ? 'Kéo một nút vào khoảng giữa các nút cùng cha để đổi thứ tự hiển thị.' : hint}
      </p>
      <FilterArea empty={empty} className="border-t border-slate-200 dark:border-slate-800">
        <ReactFlow<CardNode>
          nodes={nodes}
          edges={edges}
          nodeTypes={nodeTypes}
          onNodesChange={onNodesChange}
          onNodeDragStart={onNodeDragStart}
          onNodeDrag={onNodeDrag}
          onNodeDragStop={onNodeDragStop}
          onNodeClick={(_, node) => node.id !== ROOT_ID && toggleBranch(node.id)}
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
