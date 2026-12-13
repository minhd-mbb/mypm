import { isClosed, type Status } from './types';

/** Today: các mục một người đánh dấu để tập trung làm. Web và API dùng chung. */
export const MAX_TODAY_MARKS = 200;

/** Thứ tự hiện của Today: theo thứ tự đã xếp, mục Done, Cancelled xuống cuối. Mục không còn thấy thì bỏ. */
export function todayOrder(ids: readonly string[], byId: Record<string, { status: Status } | undefined>): string[] {
  const seen = ids.filter((id) => byId[id]);
  const closed = (id: string) => isClosed(byId[id]!.status);
  return [...seen.filter((id) => !closed(id)), ...seen.filter(closed)];
}

/** Thứ tự của tab Urgent: mục đang bật cờ và chưa đóng, ngày kết thúc gần trước, chưa có ngày xuống cuối. */
export function urgentOrder(nodes: readonly { id: string; name: string; end?: string; urgentShown: boolean }[]): string[] {
  return nodes
    .filter((node) => node.urgentShown)
    .sort((a, b) => (a.end ?? '9999').localeCompare(b.end ?? '9999') || a.name.localeCompare(b.name, 'vi'))
    .map((node) => node.id);
}
