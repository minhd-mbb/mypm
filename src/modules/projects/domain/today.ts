import { isClosed, type Status } from './types';

/** Today: các mục một người đánh dấu để tập trung làm. Web và API dùng chung. */
export const MAX_TODAY_MARKS = 200;

/** Thứ tự hiện của Today: theo thứ tự đã xếp, mục Done, Cancelled xuống cuối. Mục không còn thấy thì bỏ. */
export function todayOrder(ids: readonly string[], byId: Record<string, { status: Status } | undefined>): string[] {
  const seen = ids.filter((id) => byId[id]);
  const closed = (id: string) => isClosed(byId[id]!.status);
  return [...seen.filter((id) => !closed(id)), ...seen.filter(closed)];
}
