/** Gọi API check-in. Phản hồi là dữ liệu không tin cậy nên được kiểm tra trước khi dùng. */
import { apiFetch } from '../../../shared/auth/session';
import { isCheckIn, isCheckInRow, type CheckIn, type CheckInRow } from '../domain/checkin';
import { isItemId } from '../domain/validate';
import { Rejected } from './api';
import { REQUEST_TIMEOUT_MS } from './policy';

const timeout = () => AbortSignal.timeout(REQUEST_TIMEOUT_MS);

async function readJson(response: Response): Promise<unknown> {
  if (!response.ok) throw new Error(`API trả mã ${response.status}.`);
  return response.json();
}

const isCounts = (value: unknown): value is Record<string, number> =>
  typeof value === 'object' &&
  value !== null &&
  !Array.isArray(value) &&
  Object.entries(value).every(([id, n]) => isItemId(id) && Number.isSafeInteger(n) && (n as number) > 0);

/** Số lần check-in của từng mục từ `since` (giờ ISO UTC). */
export async function fetchTodayCounts(since: string): Promise<Record<string, number>> {
  const response = await apiFetch(`/api/checkins/today?since=${encodeURIComponent(since)}`, {
    cache: 'no-store',
    signal: timeout(),
  });
  const { counts } = (await readJson(response)) as { counts?: unknown };
  if (!isCounts(counts)) throw new Error('Phản hồi số check-in không hợp lệ.');
  return counts;
}

/** Các lần check-in gần nhất của một mục (mới trước) và tổng số. */
export async function fetchHistory(itemId: string): Promise<{ rows: CheckIn[]; total: number }> {
  const response = await apiFetch(`/api/checkins?item=${encodeURIComponent(itemId)}`, {
    cache: 'no-store',
    signal: timeout(),
  });
  const { rows, total } = (await readJson(response)) as { rows?: unknown; total?: unknown };
  if (!Array.isArray(rows) || !rows.every(isCheckIn) || !Number.isSafeInteger(total) || (total as number) < 0) {
    throw new Error('Phản hồi lịch sử check-in không hợp lệ.');
  }
  return { rows, total: total as number };
}

/** Thêm một lần check-in. API từ chối kèm lý do thì ném `Rejected`. */
export async function postCheckIn(itemId: string, note: string): Promise<CheckIn> {
  const response = await apiFetch('/api/checkins', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ itemId, note }),
    signal: timeout(),
  });
  // 409: trái quy tắc; 403: chức năng đã bị tắt.
  if (response.status === 409 || response.status === 403) {
    const { error } = (await response.json()) as { error?: unknown };
    if (typeof error === 'string') throw new Rejected(error);
  }
  const { checkin } = (await readJson(response)) as { checkin?: unknown };
  if (!isCheckIn(checkin)) throw new Error('Phản hồi check-in không hợp lệ.');
  return checkin;
}

export async function deleteCheckIn(id: number): Promise<void> {
  const response = await apiFetch(`/api/checkins/${id}`, { method: 'DELETE', signal: timeout() });
  if (!response.ok) throw new Error(`API trả mã ${response.status}.`);
}

/** Check-in của người đang đăng nhập ở mọi mục trong [from, to) (giờ ISO UTC), mới trước. */
export async function fetchCheckInRange(from: string, to: string): Promise<{ rows: CheckInRow[]; truncated: boolean }> {
  const query = new URLSearchParams({ from, to });
  const response = await apiFetch(`/api/checkins/range?${query}`, { cache: 'no-store', signal: timeout() });
  const { rows, truncated } = (await readJson(response)) as { rows?: unknown; truncated?: unknown };
  if (!Array.isArray(rows) || !rows.every(isCheckInRow) || typeof truncated !== 'boolean') {
    throw new Error('Phản hồi báo cáo check-in không hợp lệ.');
  }
  return { rows, truncated };
}
