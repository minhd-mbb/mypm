import { useEffect, useRef, useState, type ReactNode } from 'react';
import { treeGuides } from '../../../shared/lib/treeGuides';
import type { Tree } from '../domain/tree';
import { depthOf, type Computed } from '../domain/types';
import { TreeRow } from './TreeRow';

export interface OutlineTreeProps {
  tree: Tree;
  rootIds: readonly string[];
  onPick: (id: string) => void;
  /** Mục cần mở tới, cuộn tới và tô sáng (kết quả tìm). */
  reveal?: string | null;
  /** Lý do một mục không chọn được; `undefined` thì chọn được. */
  disabledReason?: (node: Computed) => string | undefined;
  /** Dấu ở cuối dòng, ví dụ mục đang được chọn. */
  mark?: (id: string) => ReactNode;
}

/** Cả cây thư mục, mở đóng riêng, chọn một mục. Mặc định mở tới Epic. */
export function OutlineTree({ tree, rootIds, onPick, reveal, disabledReason, mark }: OutlineTreeProps) {
  const [toggled, setToggled] = useState<Record<string, boolean>>({});
  const list = useRef<HTMLUListElement>(null);
  const isOpen = (node: Computed) => toggled[node.id] ?? depthOf(node.type) < depthOf('epic');

  const rows: { node: Computed; depth: number; open: boolean }[] = [];
  const walk = (id: string, depth: number) => {
    const node = tree.byId[id];
    const open = node.childIds.length > 0 && isOpen(node);
    rows.push({ node, depth, open });
    if (open) node.childIds.forEach((child) => walk(child, depth + 1));
  };
  rootIds.forEach((id) => walk(id, 0));
  const guides = treeGuides(rows.map((row) => row.depth));

  // Mở các cấp trên của mục cần hiện.
  useEffect(() => {
    if (!reveal) return;
    const above: Record<string, boolean> = {};
    for (let id = tree.byId[reveal]?.parentId; id; id = tree.byId[id].parentId) above[id] = true;
    setToggled((now) => ({ ...now, ...above }));
  }, [reveal, tree]);
  const shown = !!reveal && rows.some((row) => row.node.id === reveal);
  useEffect(() => {
    if (shown) list.current?.querySelector(`[data-node="${reveal}"]`)?.scrollIntoView?.({ block: 'nearest' });
  }, [reveal, shown]);

  return (
    <ul ref={list}>
      {rows.map(({ node, open }, index) => (
        <li
          key={node.id}
          data-node={node.id}
          data-found={node.id === reveal ? '' : undefined}
          className={`relative flex h-8 items-center gap-1.5 pr-2 pl-1 pointer-coarse:h-11 ${node.id === reveal ? 'bg-selected' : ''}`}
        >
          <TreeRow
            node={node}
            guide={guides[index]}
            open={node.childIds.length > 0 ? open : undefined}
            onToggle={() => setToggled((now) => ({ ...now, [node.id]: !open }))}
            offset={4}
            badge
            onPick={() => onPick(node.id)}
            disabled={!!disabledReason?.(node)}
            hint={disabledReason?.(node)}
          />
          <span className="ml-auto shrink-0">{mark?.(node.id)}</span>
        </li>
      ))}
    </ul>
  );
}
