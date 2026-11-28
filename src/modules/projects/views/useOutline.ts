import { useMemo } from 'react';
import type { Tree } from '../domain/tree';
import { depthOf, TYPES, type Computed, type ItemType } from '../domain/types';
import { useProjectRoute, type ViewKey } from '../routing';
import { useProjectsUi } from '../store/ui';

export interface Row {
  node: Computed;
  depth: number;
  open: boolean;
}

/** Trạng thái mở/đóng nhánh dùng chung cho Danh sách, Gantt và Mindmap. */
export function useOutline(view: ViewKey, tree: Tree, defaultOpenTo: ItemType) {
  const { scopeId } = useProjectRoute();
  const expanded = useProjectsUi((s) => s.expanded);
  const setExpanded = useProjectsUi((s) => s.setExpanded);
  const roots = useMemo(
    () => (scopeId && tree.byId[scopeId] ? [scopeId] : tree.rootIds),
    [scopeId, tree],
  );

  // Mặc định mở các cấp nằm trên defaultOpenTo; riêng gốc của phạm vi luôn mở sẵn.
  const isOpen = (node: Computed) =>
    expanded[`${view}:${node.id}`] ?? (node.id === scopeId || depthOf(node.type) < depthOf(defaultOpenTo));

  const rows: Row[] = [];
  const walk = (id: string, depth: number) => {
    const node = tree.byId[id];
    const open = node.childIds.length > 0 && isOpen(node);
    rows.push({ node, depth, open });
    if (open) node.childIds.forEach((c) => walk(c, depth + 1));
  };
  roots.forEach((id) => walk(id, 0));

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

  return { roots, rows, isOpen, toggle, openTo, levels };
}
