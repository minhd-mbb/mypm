/** Địa chỉ của Notes: `/notes?folder=<mã>&note=<mã>`; thiếu `folder` là gốc. */
import { useNavigate, useSearchParams } from 'react-router';
import { isId } from '../../shared/lib/id';

export function notesUrl(folderId: string | null, noteId?: string | null): string {
  const query = new URLSearchParams();
  if (folderId) query.set('folder', folderId);
  if (noteId) query.set('note', noteId);
  const text = query.toString();
  return text ? `/notes?${text}` : '/notes';
}

/** Vị trí đang xem. Tham số sai định dạng coi như không có (`invalid` cho biết cái nào). */
export function useNotesRoute() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const read = (name: 'folder' | 'note') => {
    const value = params.get(name);
    return { id: isId(value) ? value : null, invalid: value !== null && !isId(value) };
  };
  const folder = read('folder');
  const note = read('note');
  return {
    folderId: folder.id,
    noteId: note.id,
    invalid: { folder: folder.invalid, note: note.invalid },
    go: (folderId: string | null, noteId?: string | null, replace = false) =>
      void navigate(notesUrl(folderId, noteId), { replace }),
  };
}
