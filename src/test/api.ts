/** API giả cho test giao diện: thay `fetch` (ranh giới mạng), store và hàng đợi là mã thật. */
import { vi } from 'vitest';
import type { Change, SaveResult } from '../modules/projects/domain/changes';
import { createSeed } from '../modules/projects/domain/seed';
import type { Items } from '../modules/projects/domain/types';
import { queue, useData } from '../modules/projects/store/data';

export interface FakeApi {
  /** Dữ liệu `GET /api/items` trả về. */
  items: Items;
  /** Số đã cấp trả về cho gói ghi tiếp theo. */
  moved: SaveResult['moved'];
  /** Các gói đã nhận. */
  sent: Change[][];
  failWrites: boolean;
  failReads: boolean;
  reads: number;
  /** API không trả lời. */
  down: boolean;
}

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });

/** Đặt lại store về trạng thái đã tải `items` và nối với API giả. */
export function resetStore(items: Items = createSeed()): FakeApi {
  const api: FakeApi = { items, moved: [], sent: [], failWrites: false, failReads: false, reads: 0, down: false };
  vi.stubGlobal('fetch', async (url: string, init?: RequestInit) => {
    if (api.down) throw new TypeError('Failed to fetch');
    if (url === '/api/health') return json({ ok: true, target: 'local' });
    if (url === '/api/items') {
      api.reads++;
      return api.failReads ? json({}, 500) : json({ items: Object.values(api.items) });
    }
    if (url === '/api/changes') {
      api.sent.push((JSON.parse(init!.body as string) as { changes: Change[] }).changes);
      return api.failWrites ? json({}, 500) : json({ moved: api.moved });
    }
    return json({}, 404);
  });
  queue.clear();
  useData.setState({ items, undo: null, loadState: 'ready' });
  return api;
}
