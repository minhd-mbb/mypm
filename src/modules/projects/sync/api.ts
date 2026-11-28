/** Gọi API. Phản hồi là dữ liệu không tin cậy nên được kiểm tra trước khi dùng. */
import type { Change, SaveResult } from '../domain/changes';
import type { Items } from '../domain/types';
import { isItems } from '../domain/validate';
import { KEEPALIVE_MAX_BYTES, REQUEST_TIMEOUT_MS } from './policy';
import type { SendOptions } from './queue';

const timeout = () => AbortSignal.timeout(REQUEST_TIMEOUT_MS);

async function readJson(response: Response): Promise<unknown> {
  if (!response.ok) throw new Error(`API trả mã ${response.status}.`);
  return response.json();
}

export async function fetchItems(): Promise<Items> {
  const body = (await readJson(await fetch('/api/items', { cache: 'no-store', signal: timeout() }))) as {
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
  const response = await fetch('/api/changes', {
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

/** Database API đang dùng; `null` khi không hỏi được. */
export async function fetchTarget(): Promise<'local' | 'supabase' | null> {
  try {
    const response = await fetch('/api/health', { cache: 'no-store', signal: timeout() });
    const { target } = (await response.json()) as { target?: unknown };
    return target === 'local' || target === 'supabase' ? target : null;
  } catch {
    // Chỉ để hiển thị: không biết thì không hiện.
    return null;
  }
}
