import { STATUS_LABEL } from '../domain/types';
import type { Undo } from '../store/data';

/** Thời gian giữ cơ hội hoàn tác, dùng chung cho Toast và dải trong bảng chi tiết. */
export const UNDO_DURATION = 10000;

export const undoMessage = (undo: Undo): string => {
  if (undo.kind === 'delete') return `Đã xóa “${undo.name}”.`;
  return undo.kind === 'status'
    ? `Đã chuyển ${undo.changed} mục sang ${STATUS_LABEL[undo.status]}.`
    : (undo.message ?? `Đã co giãn ngày của ${undo.changed} mục cấp dưới.`);
};
