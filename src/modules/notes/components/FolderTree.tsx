import { treeGuides } from '../../../shared/lib/treeGuides';
import { Folder as FolderIcon, Notebook } from '../../../shared/ui/icons';
import { TreeGuides } from '../../../shared/ui/TreeGuides';
import { childrenOf } from '../domain/folders';
import { useFolders } from '../store/folders';
import { useNotesView } from '../store/view';
import { dragProps, dropProps, type Target } from './moving';

interface FolderTreeProps {
  selected: string | null;
  onOpen: (folderId: string | null) => void;
  onMove: (target: Target, to: string | null) => void;
}

interface Row {
  id: string | null;
  name: string;
  parentId: string | null;
  depth: number;
  expandable: boolean;
}

export function FolderTree({ selected, onOpen, onMove }: FolderTreeProps) {
  const folders = useFolders((s) => s.folders);
  const closed = useNotesView((s) => s.closed);
  const toggle = useNotesView((s) => s.toggle);
  const rows: Row[] = [{ id: null, name: 'Notes', parentId: null, depth: 0, expandable: false }];
  const walk = (parentId: string | null, depth: number) => {
    for (const folder of childrenOf(folders, parentId)) {
      const expandable = childrenOf(folders, folder.id).length > 0;
      rows.push({ id: folder.id, name: folder.name, parentId, depth, expandable });
      if (!closed[folder.id]) walk(folder.id, depth + 1);
    }
  };
  walk(null, 1);
  const guides = treeGuides(rows.map((row) => row.depth));

  return (
    <ul aria-label="Cây folder" className="py-2 pr-2 pl-1">
      {rows.map(({ id, name, parentId, expandable }, index) => {
        const Icon = id === null ? Notebook : FolderIcon;
        return (
          <li
            key={id ?? 'root'}
            className="relative flex items-center"
            {...(id === null ? {} : dragProps({ kind: 'folder', id, name, from: parentId }))}
            {...dropProps(folders, id, onMove)}
          >
            <TreeGuides
              {...guides[index]}
              open={id !== null && expandable ? !closed[id] : undefined}
              onToggle={() => toggle(id!)}
              label={name}
            />
            <button
              type="button"
              aria-current={selected === id ? 'page' : undefined}
              className={`flex min-h-8 min-w-0 flex-1 cursor-pointer items-center gap-2 rounded-md px-2 text-left text-sm focus-visible:ring-2 focus-visible:ring-offset-1 focus-visible:ring-focus focus-visible:ring-offset-surface focus-visible:outline-none focus-visible:ring-inset pointer-coarse:min-h-11 ${
                selected === id ? 'bg-selected font-semibold' : 'hover:bg-hover'
              }`}
              onClick={() => onOpen(id)}
            >
              <Icon className="size-4 shrink-0 text-secondary" />
              <span className="truncate">{name}</span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}
