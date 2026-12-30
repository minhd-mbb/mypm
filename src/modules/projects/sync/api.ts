/** Gọi API. Phản hồi là dữ liệu không tin cậy nên được kiểm tra trước khi dùng. */
import { apiFetch, Unauthorized } from '../../../shared/auth/session';
import type { Change, NewBatch, NewItem, SaveResult } from '../domain/changes';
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

const isCreated = (value: unknown): boolean => {
  const { id, uid, no, rank } = (value ?? {}) as Partial<Record<'id' | 'uid' | 'no' | 'rank', unknown>>;
  const count = (n: unknown) => Number.isSafeInteger(n) && (n as number) >= 0;
  return typeof id === 'string' && count(uid) && count(rank) && (no === null || count(no));
};

export async function sendChanges(changes: Change[], { keepalive = false }: SendOptions = {}): Promise<SaveResult> {
  const body = JSON.stringify({ changes });
  let response: Response;
  try {
    response = await apiFetch('/api/changes', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body,
      keepalive: keepalive && new TextEncoder().encode(body).length <= KEEPALIVE_MAX_BYTES,
      signal: timeout(),
    });
  } catch (error) {
    if (error instanceof Unauthorized) throw error;
    throw new Unreachable('Không gọi được API.', { cause: error });
  }
  if (response.status >= 500) throw new Unreachable(`API trả mã ${response.status}.`);
  await rejectIfRefused(response);
  const result = (await readJson(response)) as { moved?: unknown; created?: unknown };
  const valid =
    Array.isArray(result.moved) &&
    result.moved.every(isMoved) &&
    (result.created === undefined || (Array.isArray(result.created) && result.created.every(isCreated)));
  if (!valid) throw new Error('Phản hồi ghi không hợp lệ.');
  return result as SaveResult;
}

/** Không tới được API hoặc máy chủ lỗi: gửi lại sau thì có thể được. */
export class Unreachable extends Error {}

/** Lý do API từ chối, dùng được để hiển thị cho người dùng. */
export class Rejected extends Error {}

async function rejectIfRefused(response: Response): Promise<void> {
  // 409: trái quy tắc; 403: chức năng đã bị tắt. Cả hai gửi lại cũng vẫn bị từ chối.
  if (response.status !== 409 && response.status !== 403) return;
  const { error } = (await response.json()) as { error?: unknown };
  if (typeof error === 'string') throw new Rejected(error);
}

/** Gửi yêu cầu tạo; API từ chối kèm lý do thì ném `Rejected`. */
async function postNew(url: string, body: NewItem | NewBatch): Promise<unknown> {
  const response = await apiFetch(url, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
    signal: timeout(),
  });
  await rejectIfRefused(response);
  return readJson(response);
}

export async function createItems(batch: NewBatch): Promise<Item[]> {
  const { items } = (await postNew('/api/items/batch', batch)) as { items?: unknown };
  const matches = (item: unknown, index: number) => isItem(item) && item.id === batch.items[index].id;
  if (!Array.isArray(items) || items.length !== batch.items.length || !items.every(matches)) {
    throw new Error('Phản hồi tạo mục không hợp lệ.');
  }
  return items as Item[];
}

export async function createItem(input: NewItem): Promise<Item> {
  const { item } = (await postNew('/api/items', input)) as { item?: unknown };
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
