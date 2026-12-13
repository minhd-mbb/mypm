/** Đọc ngày lễ. Phản hồi là dữ liệu không tin cậy nên được kiểm tra trước khi dùng. */
import { apiFetch } from '../../../shared/auth/session';
import { isHoliday } from '../domain/holidays';
import { REQUEST_TIMEOUT_MS } from './policy';

export async function fetchHolidayDates(): Promise<Set<string>> {
  const response = await apiFetch('/api/holidays', { cache: 'no-store', signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS) });
  if (!response.ok) throw new Error(`API trả mã ${response.status}.`);
  const { holidays } = (await response.json()) as { holidays?: unknown };
  if (!Array.isArray(holidays) || !holidays.every(isHoliday)) throw new Error('Phản hồi ngày lễ không hợp lệ.');
  return new Set(holidays.map((holiday) => holiday.date));
}
