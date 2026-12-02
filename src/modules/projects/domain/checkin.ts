/** Một lần check-in của người dùng đang đăng nhập. */
export interface CheckIn {
  id: number;
  /** Giờ ISO do server đặt. */
  at: string;
  note: string;
}

export const MAX_NOTE_LENGTH = 500;
/** Số dòng lịch sử nhiều nhất API trả cho một mục. */
export const HISTORY_LIMIT = 200;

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
