/** Gọi API ngày lễ (thêm, xóa chỉ Superadmin được trả lời). */
import { isHoliday, type Holiday } from '../../projects';
import { call } from './call';

const readList = (body: unknown): Holiday[] | undefined => {
  const { holidays } = (body ?? {}) as { holidays?: unknown };
  return Array.isArray(holidays) && holidays.every(isHoliday) ? holidays : undefined;
};

export const listHolidays = () => call('GET', '/api/holidays', readList);
export const addHolidays = (input: { from: string; to: string; name: string }) =>
  call('POST', '/api/holidays', readList, input);
export const removeHoliday = (date: string) => call('DELETE', `/api/holidays/${encodeURIComponent(date)}`, () => null);
