import { useState } from 'react';
import { Dialog } from '../../../shared/ui/Dialog';
import { childrenOf, depthOf } from '../domain/folders';
import { useFolders } from '../store/folders';
import { canMove, type Target } from './moving';
import { UNTITLED } from './NoteList';

/** Chọn folder đích (dùng được bằng bàn phím); đích không hợp lệ bị khóa. */
export function MoveDialog({ target, onMove, onClose }: { target: Target; onMove: (to: string | null) => void; onClose: () => void }) {
  const folders = useFolders((s) => s.folders);
  const [chosen, setChosen] = useState<string | null>();
  const places: { id: string | null; name: string }[] = [{ id: null, name: 'Notes' }];
  const walk = (parentId: string | null) => {
    for (const folder of childrenOf(folders, parentId)) {
      places.push(folder);
      walk(folder.id);
    }
  };
  walk(null);

  return (
    <Dialog
      open
      onClose={onClose}
      title={`Chuyển “${target.name || UNTITLED}” tới…`}
      actions={[
        { label: 'Hủy' },
        { label: 'Chuyển', variant: 'primary', disabled: chosen === undefined, onClick: () => onMove(chosen ?? null) },
      ]}
    >
      <fieldset>
        <legend className="sr-only">Folder đích</legend>
        {places.map(({ id, name }) => {
          const allowed = canMove(folders, target, id);
          return (
            <label
              key={id ?? 'root'}
              className={`flex min-h-9 items-center gap-2 rounded-md pr-2 text-sm pointer-coarse:min-h-11 ${allowed ? 'cursor-pointer hover:bg-hover' : 'text-muted'}`}
              style={{ paddingLeft: 8 + depthOf(folders, id) * 16 }}
            >
              <input type="radio" name="move-target" disabled={!allowed} checked={chosen === id} onChange={() => setChosen(id)} />
              <span className="truncate">{name}</span>
            </label>
          );
        })}
      </fieldset>
    </Dialog>
  );
}
