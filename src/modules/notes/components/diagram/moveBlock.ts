/** Dời một khối ngoài cùng của note (dùng cho nút Lên, Xuống của khung biểu đồ). */
import type { Editor } from '@tiptap/core';
import { closeHistory } from '@tiptap/pm/history';
import { NodeSelection } from '@tiptap/pm/state';

/** Trạng thái của khung cần giữ qua lần dời: ProseMirror có thể dựng lại khung ở chỗ mới. */
export interface KeptState {
  editing: boolean;
  maximized: boolean;
  /** Nút cần có focus sau khi dời. */
  focus: 'up' | 'down' | null;
  at: number;
}
/** Khóa theo đối tượng `data` của khối (không đổi khi dời); khung mount lại thì đọc ra rồi tự xóa. */
export const keptState = new WeakMap<object, KeptState>();
const KEEP_MS = 1000;
/** Đọc trạng thái đã cất nếu còn mới; không xóa (khung xóa sau khi mount, an toàn cả khi render hai lần). */
export const peekKept = (data: object): KeptState | null => {
  const kept = keptState.get(data);
  return kept && Date.now() - kept.at < KEEP_MS ? kept : null;
};

const isBlankParagraph = (node: { type: { name: string }; content: { size: number } }) => node.type.name === 'paragraph' && node.content.size === 0;

/**
 * Khối số `index` còn dời lên, xuống được không. Xuống khóa khi sau khối chỉ còn dòng trống cuối, vì trình soạn luôn
 * giữ một dòng trống ở cuối: dời qua nó chỉ sinh thêm dòng trống.
 */
export function canMove(editor: Editor, index: number): { up: boolean; down: boolean } {
  const { doc } = editor.state;
  if (!Number.isInteger(index) || index < 0 || index >= doc.childCount) return { up: false, down: false };
  const next = index + 1;
  return { up: index > 0, down: next < doc.childCount && !(next === doc.childCount - 1 && isBlankParagraph(doc.child(next))) };
}

/** Chỉ số khối ngoài cùng bắt đầu tại `pos` (vị trí của khối trong tài liệu); -1 nếu không có. */
export function topLevelIndex(editor: Editor, pos: number): number {
  let found = -1;
  editor.state.doc.forEach((_node, offset, index) => {
    if (offset === pos) found = index;
  });
  return found;
}

/**
 * Đưa khối ngoài cùng số `from` tới khe `to` (khe `i` là trước khối `i`). Một bước hoàn tác, khối giữ chọn.
 * Không đổi chỗ (khe `from` hoặc `from + 1`) hoặc ngoài khoảng thì không làm gì và trả `false`.
 */
export function moveTopLevel(editor: Editor, from: number, to: number): boolean {
  const { doc } = editor.state;
  if (!Number.isInteger(from) || !Number.isInteger(to) || from < 0 || from >= doc.childCount || to < 0 || to > doc.childCount) return false;
  if (to === from || to === from + 1) return false;

  let start = 0;
  for (let i = 0; i < from; i++) start += doc.child(i).nodeSize;
  const node = doc.child(from);
  const end = start + node.nodeSize;
  let target = 0;
  for (let i = 0; i < to; i++) target += doc.child(i).nodeSize;
  // Chèn sau khi xóa nên vị trí ở phía sau lùi lại đúng bằng cỡ khối.
  const at = to > from ? target - node.nodeSize : target;

  const tr = closeHistory(editor.state.tr).delete(start, end).insert(at, node);
  tr.setSelection(NodeSelection.create(tr.doc, at));
  editor.view.dispatch(tr.scrollIntoView());
  return true;
}
