/** API giả cho test giao diện: thay `fetch` (ranh giới mạng), store và hàng đợi là mã thật. */
import { vi } from 'vitest';
import { useSession } from '../shared/auth/session';
import type { Change, NewBatch, NewItem, SaveResult } from '../modules/projects/domain/changes';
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
  /** Các gói tạo nhiều mục đã nhận. */
  batches: NewBatch[];
  /** Lý do API từ chối tạo. */
  createError: string | null;
  /** Còn phiên đăng nhập; `false` thì API trả 401. */
  signedIn: boolean;
  /** Số lần đăng xuất đã nhận. */
  logouts: number;
  /** Database nhận yêu cầu tạo nhưng phản hồi bị mất. */
  loseResponse: boolean;
  /** Mã mục của mọi lần xin tạo, kể cả lần bị từ chối. */
  attempts: string[][];
  /** Feedback đã lưu. */
  feedback: { content: string; updatedAt: string | null };
  /** Nội dung của mọi lần lưu feedback thành công. */
  feedbackSaves: string[];
  /** Lần lưu feedback chờ lời hứa này rồi mới trả lời. */
  hold: Promise<void> | null;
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
    batches: [],
    createError: null,
    signedIn: true,
    logouts: 0,
    loseResponse: false,
    attempts: [],
    feedback: { content: '', updatedAt: null },
    feedbackSaves: [],
    hold: null,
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
    if (url === '/api/feedback' && init?.method === 'POST') {
      await api.hold;
      if (api.failWrites) return json({}, 500);
      const { content } = JSON.parse(init.body as string) as { content: string };
      api.feedbackSaves.push(content);
      api.feedback = { content, updatedAt: new Date().toISOString() };
      return json({ updatedAt: api.feedback.updatedAt });
    }
    if (url === '/api/feedback') return api.failReads ? json({}, 500) : json(api.feedback);
    if (url === '/api/items' && init?.method === 'POST') {
      const input = JSON.parse(init.body as string) as NewItem;
      api.attempts.push([input.id]);
      if (api.createError) return json({ error: api.createError }, 409);
      if (Object.hasOwn(api.items, input.id)) return json({ error: 'Mã mục đã tồn tại.' }, 409);
      api.created.push(input);
      const { urgent, parentId, ...rest } = input;
      const type = parentId === null ? 'space' : childTypeOf(api.items[parentId].type)!;
      const numbered = type !== 'space' && type !== 'project';
      const item = { ...rest, parentId, type, uid: 9999, ...(numbered ? { no: 99 } : {}), ...(urgent ? { urgent } : {}) };
      if (api.loseResponse) {
        api.items = { ...api.items, [item.id]: item as Items[string] };
        return json({}, 500);
      }
      return json({ item }, 201);
    }
    if (url === '/api/items/batch') {
      const batch = JSON.parse(init!.body as string) as NewBatch;
      api.attempts.push(batch.items.map((entry) => entry.id));
      if (api.createError) return json({ error: api.createError }, 409);
      if (batch.items.some((entry) => Object.hasOwn(api.items, entry.id))) {
        return json({ error: 'Mã mục đã tồn tại.' }, 409);
      }
      api.batches.push(batch);
      const made: Items[string][] = [];
      batch.items.forEach(({ parent, ...entry }, index) => {
        const above = parent === null ? api.items[batch.parentId] : made[parent];
        const type = childTypeOf(above.type)!;
        made.push({ ...entry, parentId: above.id, type, description: '', status: 'todo', uid: 10000 + index, no: 90 + index });
      });
      if (api.loseResponse) {
        api.items = { ...api.items, ...Object.fromEntries(made.map((item) => [item.id, item])) };
        return json({}, 500);
      }
      return json({ items: made }, 201);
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
