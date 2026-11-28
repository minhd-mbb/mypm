import { STATUS_LABEL } from '../domain/types';
import type { StatusUndo } from '../store/data';

/** Thời gian giữ cơ hội hoàn tác, dùng chung cho Toast và dải trong bảng chi tiết. */
export const UNDO_DURATION = 10000;

export const undoMessage = (undo: StatusUndo): string =>
  `Đã chuyển ${undo.changed} mục sang ${STATUS_LABEL[undo.status]}.`;
