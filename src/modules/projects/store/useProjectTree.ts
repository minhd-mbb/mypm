/** Cây công việc đã sắp theo thứ tự của người dùng, cho module khác đọc. Chưa có dữ liệu thì tự tải. */
import { useEffect, useMemo } from 'react';
import { orderTree } from '../domain/order';
import { buildTree, type Tree } from '../domain/tree';
import { useData } from './data';
import { useProjectsUi } from './ui';

export function useProjectTree(): { tree: Tree; loadState: 'loading' | 'ready' | 'error'; reload: () => void } {
  const items = useData((s) => s.items);
  const loadState = useData((s) => s.loadState);
  const load = useData((s) => s.load);
  const order = useProjectsUi((s) => s.order);
  const tree = useMemo(() => orderTree(buildTree(items), order), [items, order]);

  useEffect(() => {
    if (useData.getState().loadState !== 'ready') void load();
  }, [load]);

  return { tree, loadState, reload: () => void load() };
}
