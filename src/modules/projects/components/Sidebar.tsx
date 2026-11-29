import { Layers } from 'lucide-react';
import type { Tree } from '../domain/tree';
import { Toggle } from '../../../shared/ui/Toggle';
import { useProjectRoute } from '../routing';
import { useProjectsUi } from '../store/ui';
import { AddSpaceButton } from './AddButton';

const ICON: Record<string, string> = { space: 'bg-violet-500', project: 'bg-sky-500', epic: 'bg-fuchsia-500' };

export function Sidebar({ tree, onNavigate }: { tree: Tree; onNavigate: () => void }) {
  const { scopeId, setScope } = useProjectRoute();
  const open = useProjectsUi((s) => s.sidebarOpen);
  const setOpen = useProjectsUi((s) => s.setSidebarOpen);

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
    // Mặc định mở đến Project: Project đóng.
    const isOpen = expandable && (open[id] ?? node.type !== 'project');
    return (
      <li key={id}>
        <div className="flex items-center" style={{ paddingLeft: depth * 14 }}>
          <Toggle open={isOpen} hidden={!expandable} onClick={() => setOpen(id, !isOpen)} />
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
    <nav aria-label="Phạm vi dự án" className="p-2">
      <div className="group flex items-center gap-1">
        <button type="button" className={itemClass(scopeId === null)} onClick={() => pick(null)}>
          <Layers className="size-4" /> MyPM
        </button>
        <AddSpaceButton onOpen={onNavigate} />
      </div>
      <ul className="mt-1">{tree.rootIds.map((id) => renderNode(id, 0))}</ul>
    </nav>
  );
}
