import { SaveStatus as Status } from '../../../shared/ui/SaveStatus';
import { notesStatus, subscribeNotes } from '../store/notes';

/** Trạng thái lưu của Notes, đặt bên phải thanh trạng thái. */
export function SaveStatus() {
  return <Status read={notesStatus} subscribe={subscribeNotes} />;
}
