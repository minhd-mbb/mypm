/** Icon Notes trên cột trái: menu đi thẳng tới folder. Nằm trong gói chính nên không được kéo trình soạn theo. */
import { useState } from 'react';
import { useNavigate } from 'react-router';
import { Folder, Notebook } from '../../../shared/ui/icons';
import { Menu, type MenuItem } from '../../../shared/ui/Menu';
import { childrenOf } from '../domain/folders';
import type { Folder as FolderData } from '../domain/types';
import { useFolders } from '../store/folders';
import { notesUrl } from '../url';

export function NotesRailMenu({ className, onNavigate }: { className: string; onNavigate?: () => void }) {
  const folders = useFolders((s) => s.folders);
  const load = useFolders((s) => s.load);
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();
  const go = (folderId: string | null) => {
    void navigate(notesUrl(folderId));
    onNavigate?.();
  };
  const toItem = (folder: FolderData): MenuItem => {
    const below = childrenOf(folders, folder.id);
    const self = { id: folder.id, label: folder.name, icon: Folder, onSelect: () => go(folder.id) };
    // Mục mở submenu không tự chọn được: mục đầu của submenu là chính folder đó.
    return below.length ? { id: folder.id, label: folder.name, children: [self, ...below.map(toItem)] } : self;
  };

  return (
    <Menu
      label="Folder của Notes"
      tooltip="Notes"
      side="right"
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (next) void load();
      }}
      trigger={
        <button type="button" aria-label="Notes" className={className}>
          <Notebook className="size-5" />
        </button>
      }
      items={[{ id: 'root', label: 'Mở Notes', icon: Notebook, onSelect: () => go(null) }, ...childrenOf(folders, null).map(toItem)]}
    />
  );
}
