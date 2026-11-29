/** Gọi API. Phản hồi là dữ liệu không tin cậy nên được kiểm tra trước khi dùng. */
import { apiFetch } from '../../../shared/auth/session';
import type { Change, NewItem, SaveResult } from '../domain/changes';
import type { Item, Items } from '../domain/types';
import { isItem, isItems } from '../domain/validate';
import { KEEPALIVE_MAX_BYTES, REQUEST_TIMEOUT_MS } from './policy';
import type { SendOptions } from './queue';

const timeout = () => AbortSignal.timeout(REQUEST_TIMEOUT_MS);

async function readJson(response: Response): Promise<unknown> {
  if (!response.ok) throw new Error(`API trả mã ${response.status}.`);
  return response.json();
}

export async function fetchItems(): Promise<Items> {
  const body = (await readJson(await apiFetch('/api/items', { cache: 'no-store', signal: timeout() }))) as {
    items?: unknown;
  };
  if (!Array.isArray(body.items)) throw new Error('Phản hồi thiếu danh sách mục.');
  const items = Object.fromEntries(
    body.items.map((item: unknown) => [(item as { id?: unknown } | null)?.id as string, item]),
  );
  if (!isItems(items)) throw new Error('Dữ liệu từ API không hợp lệ.');
  return items;
}

const isMoved = (value: unknown): boolean => {
  const { id, no } = (value ?? {}) as { id?: unknown; no?: unknown };
  return typeof id === 'string' && (no === null || (Number.isSafeInteger(no) && (no as number) > 0));
};

export async function sendChanges(changes: Change[], { keepalive = false }: SendOptions = {}): Promise<SaveResult> {
  const body = JSON.stringify({ changes });
  const response = await apiFetch('/api/changes', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body,
    keepalive: keepalive && new TextEncoder().encode(body).length <= KEEPALIVE_MAX_BYTES,
    signal: timeout(),
  });
  const result = (await readJson(response)) as { moved?: unknown };
  if (!Array.isArray(result.moved) || !result.moved.every(isMoved)) throw new Error('Phản hồi ghi không hợp lệ.');
  return result as SaveResult;
}

/** Lý do API từ chối, dùng được để hiển thị cho người dùng. */
export class Rejected extends Error {}

export async function createItem(input: NewItem): Promise<Item> {
  const response = await apiFetch('/api/items', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(input),
    signal: timeout(),
  });
  if (response.status === 409) {
    const { error } = (await response.json()) as { error?: unknown };
    if (typeof error === 'string') throw new Rejected(error);
  }
  const { item } = (await readJson(response)) as { item?: unknown };
  if (!isItem(item) || item.id !== input.id || item.parentId !== input.parentId) {
    throw new Error('Phản hồi tạo mục không hợp lệ.');
  }
  return item;
}

/** Database API đang dùng; `null` khi không hỏi được. */
export async function fetchTarget(): Promise<'local' | 'supabase' | null> {
  try {
    const response = await apiFetch('/api/health', { cache: 'no-store', signal: timeout() });
    const { target } = (await response.json()) as { target?: unknown };
    return target === 'local' || target === 'supabase' ? target : null;
  } catch {
    // Chỉ để hiển thị: không biết thì không hiện.
    return null;
  }
}
