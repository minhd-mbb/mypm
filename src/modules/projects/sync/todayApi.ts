/** Gọi API Today. Phản hồi là dữ liệu không tin cậy nên được kiểm tra trước khi dùng. */
import { apiFetch } from '../../../shared/auth/session';
import { isItemId } from '../domain/validate';
import { REQUEST_TIMEOUT_MS } from './policy';

const timeout = () => AbortSignal.timeout(REQUEST_TIMEOUT_MS);

export async function fetchToday(): Promise<string[]> {
  const response = await apiFetch('/api/today', { cache: 'no-store', signal: timeout() });
  if (!response.ok) throw new Error(`API trả mã ${response.status}.`);
  const { itemIds } = (await response.json()) as { itemIds?: unknown };
  if (!Array.isArray(itemIds) || !itemIds.every(isItemId)) throw new Error('Phản hồi Today không hợp lệ.');
  return itemIds;
}

export async function saveToday(itemId: string, on: boolean): Promise<void> {
  const response = await apiFetch(`/api/today/${encodeURIComponent(itemId)}`, {
    method: on ? 'PUT' : 'DELETE',
    signal: timeout(),
  });
  if (response.ok) return;
  const { error } = (await response.json().catch(() => ({}))) as { error?: unknown };
  throw new Error(typeof error === 'string' ? error : `API trả mã ${response.status}.`);
}

export async function saveTodayOrder(itemIds: readonly string[]): Promise<void> {
  const response = await apiFetch('/api/today/order', {
    method: 'PUT',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ itemIds }),
    signal: timeout(),
  });
  if (!response.ok) throw new Error(`API trả mã ${response.status}.`);
}
