/** API giả cho test giao diện: thay `fetch` (ranh giới mạng), store và hàng đợi là mã thật. */
import { vi } from 'vitest';
import { useSession } from '../shared/auth/session';
import type { Change, NewItem, SaveResult } from '../modules/projects/domain/changes';
import { createSeed } from '../modules/projects/domain/seed';
import { childTypeOf } from '../modules/projects/domain/remove';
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
  /** Các yêu cầu tạo mục đã nhận. */
  created: NewItem[];
  /** Lý do API từ chối tạo. */
  createError: string | null;
  /** Còn phiên đăng nhập; `false` thì API trả 401. */
  signedIn: boolean;
  /** Số lần đăng xuất đã nhận. */
  logouts: number;
}

export const FAKE_USER = { id: 'u1', username: 'thu-nghiem', role: 'superadmin' };
/** Mật khẩu giả mà API giả chấp nhận. */
export const FAKE_PASSWORD = 'mat-khau-thu-nghiem-1';

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });

/** Đặt lại store về trạng thái đã tải `items` và nối với API giả. */
export function resetStore(items: Items = createSeed()): FakeApi {
  const api: FakeApi = {
    items,
    moved: [],
    sent: [],
    failWrites: false,
    failReads: false,
    reads: 0,
    down: false,
    created: [],
    createError: null,
    signedIn: true,
    logouts: 0,
  };
  vi.stubGlobal('fetch', async (url: string, init?: RequestInit) => {
    if (api.down) throw new TypeError('Failed to fetch');
    if (url === '/api/auth/login') {
      const { password } = JSON.parse(init!.body as string) as { password: string };
      if (password !== FAKE_PASSWORD) return json({ error: 'Tên đăng nhập hoặc mật khẩu không đúng.' }, 401);
      api.signedIn = true;
      return json({ user: FAKE_USER });
    }
    if (!api.signedIn) return new Response(null, { status: 401 });
    if (url === '/api/auth/me') return json({ user: FAKE_USER });
    if (url === '/api/auth/logout') {
      api.signedIn = false;
      api.logouts++;
      return new Response(null, { status: 204 });
    }
    if (url === '/api/health') return json({ ok: true, target: 'local' });
    if (url === '/api/items' && init?.method === 'POST') {
      const input = JSON.parse(init.body as string) as NewItem;
      if (api.createError) return json({ error: api.createError }, 409);
      api.created.push(input);
      const { urgent, parentId, ...rest } = input;
      const type = childTypeOf(api.items[parentId].type)!;
      const item = { ...rest, parentId, type, uid: 9999, ...(type === 'project' ? {} : { no: 99 }), ...(urgent ? { urgent } : {}) };
      return json({ item }, 201);
    }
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
  useSession.setState({ status: 'in', user: FAKE_USER });
  useData.setState({ items, undo: null, loadState: 'ready' });
  return api;
}
