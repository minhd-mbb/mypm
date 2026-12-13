import { useMemo } from 'react';
import { filterTree } from '../domain/filter';
import type { Tree } from '../domain/tree';
import { depthOf, TYPES, type Computed, type ItemType } from '../domain/types';
import { useProjectRoute, type ViewKey } from '../routing';
import { useProjectsUi } from '../store/ui';

export interface Row {
  node: Computed;
  depth: number;
  open: boolean;
  /** Có cấp dưới đang được phép hiện. */
  expandable: boolean;
  /** Không khớp bộ lọc, hiện để biết vị trí của mục khớp. */
  context: boolean;
}

/** Mở/đóng nhánh và lọc, dùng chung cho Danh sách, Gantt và Mindmap. */
export function useOutline(view: ViewKey, tree: Tree, defaultOpenTo: ItemType) {
  const { scopeId } = useProjectRoute();
  const { expanded, setExpanded, filter } = useProjectsUi();
  const roots = useMemo(
    () => (scopeId && tree.byId[scopeId] ? [scopeId] : tree.rootIds),
    [scopeId, tree],
  );
  const found = useMemo(() => filterTree(tree, roots, filter), [tree, roots, filter]);

  const isShown = (id: string) => !found || found.matched.has(id) || found.context.has(id);
  const isContext = (id: string) => !!found?.context.has(id);
  const childrenOf = (id: string) => tree.byId[id].childIds.filter(isShown);
  const visibleRoots = roots.filter(isShown);

  // Mặc định mở các cấp trên defaultOpenTo, gốc phạm vi luôn mở. Lọc không đổi trạng thái đóng mở.
  const isOpen = (node: Computed) =>
    expanded[`${view}:${node.id}`] ?? (node.id === scopeId || depthOf(node.type) < depthOf(defaultOpenTo));

  const rows: Row[] = [];
  const walk = (id: string, depth: number) => {
    const node = tree.byId[id];
    const children = childrenOf(id);
    const open = children.length > 0 && isOpen(node);
    rows.push({ node, depth, open, expandable: children.length > 0, context: isContext(id) });
    if (open) children.forEach((c) => walk(c, depth + 1));
  };
  visibleRoots.forEach((id) => walk(id, 0));

  const toggle = (node: Computed) => setExpanded({ [`${view}:${node.id}`]: !isOpen(node) });
  const openTo = (level: ItemType) =>
    setExpanded(
      Object.fromEntries(
        Object.values(tree.byId).map((n) => [`${view}:${n.id}`, depthOf(n.type) < depthOf(level)]),
      ),
    );

  /** Các cấp có thể chọn trong "Mở đến": chỉ những cấp nằm dưới gốc của phạm vi. */
  const rootNode = tree.byId[roots[0]];
  const levels = TYPES.slice(rootNode ? depthOf(rootNode.type) + 1 : 1);
  /** Cấp mà các dòng đang mở khớp đúng; đóng mở riêng từng nhánh thì không có. */
  const openLevel = levels.find((level) =>
    rows.every((r) => !r.expandable || r.open === depthOf(r.node.type) < depthOf(level)),
  );
  /** Đang lọc mà trong phạm vi không có mục nào khớp. */
  const empty = !!found && found.matched.size === 0;

  const filtering = !!found;

  return { roots, visibleRoots, rows, childrenOf, isContext, isOpen, toggle, openTo, levels, openLevel, empty, filtering };
}
