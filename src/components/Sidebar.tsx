import { Layers, RotateCcw } from 'lucide-react';
import { useState } from 'react';
import type { Tree } from '../domain/tree';
import { useData } from '../store/data';
import { useUi } from '../store/ui';
import { Toggle } from './common';

const ICON: Record<string, string> = { space: 'bg-violet-500', project: 'bg-sky-500', epic: 'bg-fuchsia-500' };

export function Sidebar({ tree, onNavigate }: { tree: Tree; onNavigate: () => void }) {
  const scopeId = useUi((s) => s.scopeId);
  const setScope = useUi((s) => s.setScope);
  const openDetail = useUi((s) => s.openDetail);
  const reset = useData((s) => s.reset);
  const [open, setOpen] = useState<Record<string, boolean>>({});

  const pick = (id: string | null) => {
    setScope(id);
    onNavigate();
  };
  const itemClass = (active: boolean) =>
    `flex w-full min-w-0 cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm ${
      active
        ? 'bg-indigo-100 font-medium text-indigo-900 dark:bg-indigo-500/25 dark:text-indigo-100'
        : 'hover:bg-slate-100 dark:hover:bg-slate-800'
    }`;

  // Thanh bên chỉ hiện đến cấp Epic.
  const renderNode = (id: string, depth: number) => {
    const node = tree.byId[id];
    const expandable = node.type !== 'epic' && node.childIds.length > 0;
    const isOpen = expandable && (open[id] ?? true);
    return (
      <li key={id}>
        <div className="flex items-center" style={{ paddingLeft: depth * 14 }}>
          <Toggle open={isOpen} hidden={!expandable} onClick={() => setOpen({ ...open, [id]: !isOpen })} />
          <button type="button" className={itemClass(scopeId === id)} onClick={() => pick(id)}>
            <span className={`size-2 shrink-0 rounded-sm ${ICON[node.type]}`} />
            <span className="truncate">{node.name}</span>
          </button>
        </div>
        {isOpen && <ul>{node.childIds.map((c) => renderNode(c, depth + 1))}</ul>}
      </li>
    );
  };

  return (
    <div className="flex h-full flex-col">
      <div className="flex h-14 shrink-0 items-center gap-2 border-b border-slate-200 px-4 dark:border-slate-800">
        <span className="flex size-8 items-center justify-center rounded-lg bg-indigo-600 text-sm font-bold text-white">
          M
        </span>
        <span className="font-semibold">MyPM</span>
      </div>
      <nav className="flex-1 overflow-y-auto p-2">
        <button type="button" className={itemClass(scopeId === null)} onClick={() => pick(null)}>
          <Layers className="size-4" /> Tất cả
        </button>
        <ul className="mt-1">{tree.rootIds.map((id) => renderNode(id, 0))}</ul>
      </nav>
      <div className="shrink-0 border-t border-slate-200 p-3 dark:border-slate-800">
        <button
          type="button"
          className="btn w-full justify-center"
          onClick={() => {
            if (!window.confirm('Xóa mọi thay đổi và nạp lại dữ liệu giả lập ban đầu?')) return;
            reset();
            openDetail(null);
          }}
        >
          <RotateCcw className="size-4" /> Reset dữ liệu
        </button>
      </div>
    </div>
  );
}
