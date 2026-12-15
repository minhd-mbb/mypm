import { Dialog } from '../../../shared/ui/Dialog';
import { countInside } from '../domain/folders';
import { useFolders } from '../store/folders';
import type { Target } from './moving';
import { UNTITLED } from './NoteList';

/** Xác nhận xóa hẳn; folder có nội dung thì nêu số bị xóa theo. */
export function DeleteDialog({ target, onConfirm, onClose }: { target: Target; onConfirm: () => void; onClose: () => void }) {
  const folders = useFolders((s) => s.folders);
  const folder = target.kind === 'folder';
  const inside = folder ? countInside(folders, target.id) : { folders: 0, notes: 0 };
  const also = inside.folders + inside.notes > 0 ? ` cùng ${inside.folders} folder con và ${inside.notes} note` : '';
  return (
    <Dialog
      open
      onClose={onClose}
      title={folder ? 'Xóa folder?' : 'Xóa note?'}
      description={`“${target.name || UNTITLED}”${also} sẽ bị xóa. Không hoàn tác được.`}
      actions={[{ label: 'Hủy' }, { label: 'Xóa', variant: 'danger', onClick: onConfirm }]}
    />
  );
}
