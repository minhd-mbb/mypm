/** Một lần check-in của người dùng đang đăng nhập. */
import { isItemId } from './validate';

export interface CheckIn {
  id: number;
  /** Giờ ISO do server đặt. */
  at: string;
  note: string;
}

export const MAX_NOTE_LENGTH = 500;
/** Số dòng lịch sử nhiều nhất API trả cho một mục. */
export const HISTORY_LIMIT = 200;
/** Số dòng nhiều nhất API trả cho một kỳ báo cáo. */
export const REPORT_LIMIT = 1000;
/** Khoảng đọc dài nhất của báo cáo: một tháng, dư một ngày cho lệch giờ mùa. */
export const REPORT_MAX_DAYS = 32;

/** Một lần check-in trong báo cáo: kèm mục được check-in. */
export type CheckInRow = CheckIn & { itemId: string };

/** Phản hồi từ API là dữ liệu không tin cậy. */
export function isCheckIn(value: unknown): value is CheckIn {
  if (typeof value !== 'object' || value === null) return false;
  const { id, at, note } = value as Record<string, unknown>;
  return (
    Number.isSafeInteger(id) &&
    (id as number) > 0 &&
    typeof at === 'string' &&
    !Number.isNaN(Date.parse(at)) &&
    typeof note === 'string' &&
    note.length <= MAX_NOTE_LENGTH
  );
}

export function isCheckInRow(value: unknown): value is CheckInRow {
  if (!isCheckIn(value)) return false;
  const { itemId } = value as Partial<CheckInRow>;
  return typeof itemId === 'string' && isItemId(itemId);
}
