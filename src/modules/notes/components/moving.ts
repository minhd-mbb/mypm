/** Chuyển folder, note: kiểm đích hợp lệ và kéo thả (HTML5). */
import type { DragEvent } from 'react';
import { canMoveFolder } from '../domain/folders';
import type { Folder } from '../domain/types';

/** Một folder hoặc note đang được thao tác; `from` là folder đang chứa nó. */
export interface Target {
  kind: 'folder' | 'note';
  id: string;
  name: string;
  from: string | null;
}

export const canMove = (folders: Folder[], target: Target, to: string | null): boolean =>
  to !== target.from && (target.kind === 'note' || canMoveFolder(folders, target.id, to));

/** Trình duyệt không cho đọc dữ liệu kéo lúc đang rê, nên nhớ lại ở đây. */
let dragging: Target | null = null;

export const dragProps = (target: Target) => ({
  draggable: true,
  onDragStart: (event: DragEvent) => {
    dragging = target;
    event.dataTransfer.setData(`application/x-mypm-${target.kind}`, target.id);
  },
  onDragEnd: () => {
    dragging = null;
  },
});

/** Đích không hợp lệ thì không `preventDefault`, trình duyệt tự hiện dấu cấm. */
export const dropProps = (folders: Folder[], to: string | null, onMove: (target: Target, to: string | null) => void) => ({
  onDragOver: (event: DragEvent) => {
    if (dragging && canMove(folders, dragging, to)) event.preventDefault();
  },
  onDrop: (event: DragEvent) => {
    if (!dragging || !canMove(folders, dragging, to)) return;
    event.preventDefault();
    onMove(dragging, to);
    dragging = null;
  },
});
