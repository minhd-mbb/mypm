import { useEffect, useRef, useState } from 'react';
import { StatusLegend } from '../components/common';
import { FilterArea } from '../components/FilterArea';
import { MindCard, type MindContent } from '../components/MindCard';
import { NodeSearch } from '../components/NodeSearch';
import { MindmapCanvas, ROOT_ID } from '../../../shared/mindmap/MindmapCanvas';
import { floatMessage } from '../../../shared/lib/floatMessage';
import { isFiltering, matchesFilter } from '../domain/filter';
import { buildTree, canMove, pathTo, subtreeIds, type Tree } from '../domain/tree';
import { depthOf, TYPE_LABEL, TYPES, parentTypeOf } from '../domain/types';
import { useData } from '../store/data';
import { useRightsOf, useRole } from '../store/rights';
import { useProjectRoute } from '../routing';
import { useProjectsUi } from '../store/ui';
import { OpenToButtons } from './OpenToButtons';
import { useOutline } from './useOutline';

export default function MindmapView({ tree }: { tree: Tree }) {
  const items = useData((s) => s.items);
  const move = useData((s) => s.move);
  const { openDetail, itemId, newParentId } = useProjectRoute();
  const setExpanded = useProjectsUi((s) => s.setExpanded);
  const reorder = useData((s) => s.reorder);
  const { roots, visibleRoots, childrenOf, isContext, isOpen, toggle, openTo, levels, empty, filtering } = useOutline(
    'mindmap',
    tree,
    'epic',
  );
  const filter = useProjectsUi((s) => s.filter);
  const createQuick = useData((s) => s.createQuick);
  const flushNow = useData((s) => s.flushNow);
  const rights = useRightsOf();
  const role = useRole();
  /** Node vừa bấm, vừa tạo hoặc vừa tìm. */
  const [selected, setSelected] = useState<string | null>(null);
  /** Node vừa tạo, đang mở sẵn ô tên. */
  const [editing, setEditing] = useState<string | null>(null);
  // Rời view thì lưu ngay phần đang chờ.
  useEffect(() => () => useData.getState().flushNow(), []);

  const add = (parentId: string) => {
    const id = createQuick(parentId);
    if (!id) return;
    // Mở nhánh cha và đưa node mới vào giữa khung.
    reveal(id);
    const current = useProjectsUi.getState().filter;
    const node = buildTree(useData.getState().items).byId[id];
    if (isFiltering(current) && !matchesFilter(node, current)) {
      floatMessage.show({ content: `Đã thêm ${TYPE_LABEL[node.type]} “${node.name}”, đang bị bộ lọc ẩn`, highlight: 'warning', timeout: 5 });
    } else setEditing(id);
  };
  // Node chỉ dựng lại khi nội dung đổi, nên gọi qua ref để luôn dùng dữ liệu mới nhất.
  const addRef = useRef(add);
  addRef.current = add;

  const toggleRef = useRef((_: string) => {});
  toggleRef.current = (id) => toggle(tree.byId[id]);

  // Bảng chi tiết phụ thuộc URL hiện tại nên cũng gọi qua ref.
  const detailRef = useRef((_: string) => {});
  detailRef.current = (id) => {
    // Bảng chi tiết gọi API theo mã mục: mục phải có trong database.
    flushNow();
    setSelected(id);
    openDetail(id);
  };
  /** Bấm vào node: mở hoặc đóng cấp ngay dưới, kể cả sâu hơn mức ở "Mở đến". */
  const toggleBranch = (id: string) => {
    setSelected(id);
    if (childrenOf(id).length > 0) toggle(tree.byId[id]);
  };

  const [focus, setFocus] = useState<{ id: string; seq: number } | null>(null);
  /** Mở các cấp trên, đánh dấu chọn và đưa node vào giữa. */
  const reveal = (id: string) => {
    // Đọc từ store: mục vừa tạo chưa có trong `tree` của lần dựng này.
    const above = pathTo(useData.getState().items, id).slice(0, -1);
    setExpanded(Object.fromEntries(above.map((p) => [`mindmap:${p.id}`, true])));
    setSelected(id);
    setFocus((current) => ({ id, seq: (current?.seq ?? 0) + 1 }));
  };
  /** Các mục đang được phép hiện trong phạm vi và bộ lọc, kể cả ở nhánh đóng. */
  const collect = (id: string): string[] => [id, ...childrenOf(id).flatMap(collect)];

  // "Mở đến" và đổi bộ lọc làm cây đổi hẳn: khung vẽ canh lại khung nhìn.
  const [fitSeq, setFitSeq] = useState(0);
  const refit = () => setFitSeq((n) => n + 1);
  const filtered = useRef(filter);
  useEffect(() => {
    if (filtered.current === filter) return;
    filtered.current = filter;
    refit();
  }, [filter]);

  const isExpanded = (id: string) => childrenOf(id).length > 0 && isOpen(tree.byId[id]);
  /** Cấp sâu nhất đang hiện, để làm sáng nút "Mở đến" tương ứng. */
  const deepest = (id: string): number =>
    Math.max(depthOf(tree.byId[id].type), ...(isExpanded(id) ? childrenOf(id).map(deepest) : []));
  const shownLevel = TYPES[Math.max(0, ...(roots.length === 1 ? [deepest(roots[0])] : visibleRoots.map(deepest)))];

  const content = (id: string): MindContent => {
    const item = id === ROOT_ID ? null : tree.byId[id];
    return {
      item,
      context: !!item && isContext(item.id),
      highlight: filtering,
      editing: editing === id,
      onEdited: () => setEditing(null),
      onToggle: () => item && toggleRef.current(item.id),
      onAdd: () => item && addRef.current(item.id),
      onSelect: () => setSelected(id),
      onDetail: () => detailRef.current(id),
    };
  };
  const contentKey = (id: string) =>
    id === ROOT_ID ? '' : `${isContext(id)}:${filtering}:${editing === id}:${JSON.stringify(tree.byId[id])}`;

  const [hint] = useState(() => {
    const types = Array.from(new Set(Object.values(tree.byId).map((n) => n.type)));
    const sample = types.includes('task') ? 'task' : 'subtask';
    return `Kéo một nút thả lên ${TYPE_LABEL[parentTypeOf(sample)!]} khác để chuyển ${TYPE_LABEL[sample]} (tương tự cho các cấp khác); thả vào khoảng giữa các nút cùng cha để đổi thứ tự.`;
  });

  return (
    <MindmapCanvas<MindContent>
      roots={roots.length === 1 ? roots : visibleRoots}
      childrenOf={childrenOf}
      isOpen={(id) => isOpen(tree.byId[id])}
      content={content}
      contentKey={contentKey}
      card={MindCard}
      selected={selected}
      onNodeClick={toggleBranch}
      focus={focus}
      fitSeq={fitSeq}
      draggable={(id) => tree.byId[id].type !== 'space' && id !== roots[0]}
      subtreeOf={(id) => subtreeIds(tree, id)}
      parentOf={(id) => tree.byId[id]?.parentId ?? null}
      allChildrenOf={(id) => tree.byId[id].childIds}
      canDrop={(id, targetId) => canMove(items, id, targetId) && rights(id).remove && rights(targetId).add}
      onDrop={(id, targetId) => {
        setExpanded({ [`mindmap:${targetId}`]: true });
        move(id, targetId, { slow: true });
      }}
      canReorder={(id) => rights(id).edit}
      onReorder={(ids) => reorder(ids, { slow: true })}
      onLocate={selected && tree.byId[selected] ? () => reveal(selected) : undefined}
      panelOpen={!!itemId || !!newParentId}
      toolbar={
        <>
          <OpenToButtons
            levels={levels}
            active={shownLevel}
            onPick={(level) => {
              openTo(level);
              refit();
            }}
          />
          <NodeSearch tree={tree} ids={visibleRoots.flatMap(collect)} onPick={reveal} />
        </>
      }
      aside={<StatusLegend />}
      hint={role === 'viewer' ? 'Kéo một nút vào khoảng giữa các nút cùng cha để đổi thứ tự hiển thị.' : hint}
      area={(flow) => (
        <FilterArea empty={empty} className="border-t border-slate-200 dark:border-slate-800">
          {flow}
        </FilterArea>
      )}
    />
  );
}
