/** API giả cho test giao diện: thay `fetch` (ranh giới mạng), store và hàng đợi là mã thật. */
import { holidayDates } from '../modules/projects/domain/holidays';
import { vi } from 'vitest';
import { useSession, type SessionUser } from '../shared/auth/session';
import { MODULE_IDS } from '../shared/domain/modules';
import type { Change, NewBatch, NewItem, SaveResult } from '../modules/projects/domain/changes';
import type { RecurringTask } from '../modules/projects/domain/recurrence';
import type { MindNode } from '../modules/mindmaps/domain/doc';
import { resetMaps } from '../modules/mindmaps/store/maps';
import { EMPTY_DOC, type RichDoc } from '../modules/notes/domain/content';
import { resetFolders } from '../modules/notes/store/folders';
import { resetNotes } from '../modules/notes/store/notes';
import { createSeed } from '../modules/projects/domain/seed';
import { childTypeOf } from '../modules/projects/domain/remove';
import type { Items } from '../modules/projects/domain/types';
import { queue, useData } from '../modules/projects/store/data';
import { useToday } from '../modules/projects/store/today';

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
  /** Phiên đã bị thu hồi: API trả 401 kèm lý do. */
  revoked: boolean;
  /** Tài khoản bị khóa. */
  inactive: boolean;
  /** Đăng nhập đang đòi mã xác nhận; mã đúng là `ACDEF`. */
  needCaptcha: boolean;
  /** Số mã xác nhận đã cấp. */
  captchas: number;
  /** Mật khẩu mới của các lần đổi thành công. */
  passwordChanges: string[];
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
  /** Check-in đã lưu (mọi người dùng giả là một người). */
  checkins: { id: number; itemId: string; at: string; note: string }[];
  /** Các yêu cầu check-in đã nhận, kể cả bị từ chối. */
  checkinPosts: { itemId: string; note: string }[];
  /** Mã các dòng check-in đã xin xóa. */
  checkinDeletes: number[];
  /** Check-in chờ lời hứa này rồi mới trả lời. */
  checkinHold: Promise<void> | null;
  /** Số lần hỏi số check-in hôm nay. */
  checkinTodayReads: number;
  /** Địa chỉ của mọi lần đọc theo kỳ báo cáo. */
  checkinRangeReads: string[];
  /** API báo còn dòng cũ hơn chưa trả. */
  checkinRangeTruncated: boolean;
  /** Việc lặp lại đã lưu, theo mã. */
  recurring: Record<string, RecurringTask>;
  /** Dấu đã làm, dạng `<mã việc>@<ngày>`. */
  recurringMarks: string[];
  /** Các lệnh gọi việc lặp lại đã nhận, dạng `METHOD đường dẫn`. */
  recurringCalls: string[];
  /** Thao tác ghi việc lặp lại chờ lời hứa này rồi mới trả lời. */
  recurringHold: Promise<void> | null;
  /** Số lần đọc danh sách việc lặp lại. */
  recurringReads: number;
  /** User mà API quản lý user trả về. */
  users: { id: string; username: string; role: string; active: boolean }[];
  holidays: { date: string; name: string }[];
  today: string[];
  todayFails: boolean;
  /** Bản vẽ Free mindmap, theo mã. */
  maps: Record<string, { id: string; name: string; nodes: MindNode[]; version: number }>;
  /** Mã bản vẽ của mỗi lần ghi (`PUT`). */
  mapSaves: string[];
  /** Folder của Notes; số note mỗi folder tính từ `notes`. */
  noteFolders: { id: string; parentId: string | null; name: string }[];
  /** Note, theo mã. */
  notes: Record<string, { title: string; content: RichDoc; folderId: string | null; version: number; updatedAt: string }>;
  /** Mã note của mỗi lần ghi (`PUT`). */
  noteSaves: string[];
  /** Quyền đã gán, theo mã user. */
  grants: Record<string, string[]>;
  /** Chức năng được dùng, theo mã user; thiếu là đủ cả. */
  modules: Record<string, string[]>;
  /** Người mà API đăng nhập và `/me` trả về. */
  me: SessionUser;
  /** Mật khẩu Superadmin đã cấp, theo mã user. */
  userPasswords: Record<string, string>;
  /** Các lệnh gọi `/api/users` đã nhận, dạng `METHOD đường dẫn`. */
  userCalls: string[];
  /** Lý do API từ chối ghi user. */
  userError: string | null;
}

export const FAKE_USER: SessionUser = { id: 'u1', username: 'thu-nghiem', role: 'superadmin', modules: [...MODULE_IDS] };
/** Mật khẩu giả mà API giả chấp nhận. */
export const FAKE_PASSWORD = 'mat-khau-thu-nghiem-1';

const FAKE_CONTAINERS = [
  { id: 's1', type: 'space', parentId: null, name: 'Space Một', code: 'MOT' },
  { id: 'p1', type: 'project', parentId: 's1', name: 'Dự án A', code: 'A' },
  { id: 's2', type: 'space', parentId: null, name: 'Space Hai', code: 'HAI' },
  { id: 'p2', type: 'project', parentId: 's2', name: 'Dự án B', code: 'B' },
];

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
    revoked: false,
    inactive: false,
    needCaptcha: false,
    captchas: 0,
    passwordChanges: [],
    loseResponse: false,
    attempts: [],
    feedback: { content: '', updatedAt: null },
    feedbackSaves: [],
    hold: null,
    checkins: [],
    checkinPosts: [],
    checkinDeletes: [],
    checkinHold: null,
    checkinTodayReads: 0,
    checkinRangeReads: [],
    checkinRangeTruncated: false,
    recurring: {},
    recurringMarks: [],
    recurringCalls: [],
    recurringHold: null,
    recurringReads: 0,
    users: [],
    holidays: [],
    today: [],
    todayFails: false,
    maps: {},
    mapSaves: [],
    noteFolders: [],
    notes: {},
    noteSaves: [],
    grants: {},
    modules: {},
    me: FAKE_USER,
    userPasswords: {},
    userCalls: [],
    userError: null,
  };
  /** Số lượt ghi note, để ngày sửa luôn tăng. */
  let writes = 0;
  vi.stubGlobal('fetch', async (url: string, init?: RequestInit) => {
    if (api.down) throw new TypeError('Failed to fetch');
    const captcha = () => ({ id: `c${++api.captchas}`, image: `data:image/svg+xml;base64,${btoa(`<svg>${api.captchas}</svg>`)}` });
    if (url === '/api/auth/captcha') return json({ captcha: captcha() });
    if (url === '/api/auth/login') {
      const body = JSON.parse(init!.body as string) as { password: string; captcha?: string };
      const refuse = (error: string, code: string) => {
        api.needCaptcha = true;
        return json({ error, code, captcha: captcha() }, 401);
      };
      if (api.needCaptcha && !body.captcha) return refuse('Nhập mã xác nhận để tiếp tục.', 'captcha-needed');
      if (api.needCaptcha && body.captcha?.toUpperCase() !== 'ACDEF') return refuse('Mã xác nhận không đúng, hãy thử lại.', 'captcha');
      if (body.password !== FAKE_PASSWORD) return refuse('Sai username hoặc password, hãy thử lại.', 'credentials');
      if (api.inactive) return refuse('User cần active trước khi sử dụng, thông báo admin để thực hiện.', 'inactive');
      api.signedIn = true;
      api.revoked = false;
      return json({ user: api.me });
    }
    if (!api.signedIn) return new Response(null, { status: 401 });
    if (api.revoked && url !== '/api/auth/logout') return json({ reason: 'relogin' }, 401);
    if (url === '/api/auth/password/check' || url === '/api/auth/password') {
      const body = JSON.parse(init!.body as string) as { current?: string; password: string };
      const current = body.current ?? body.password;
      if (current !== FAKE_PASSWORD) return json({ error: 'Mật khẩu hiện tại không đúng.' }, 400);
      if (url === '/api/auth/password/check') return new Response(null, { status: 204 });
      if (body.password.length < 8) return json({ error: 'Mật khẩu cần ít nhất 8 ký tự.' }, 400);
      api.passwordChanges.push(body.password);
      api.revoked = true;
      return new Response(null, { status: 204 });
    }
    if (url === '/api/auth/me') return json({ user: api.me });
    if (url === '/api/auth/logout') {
      api.signedIn = false;
      api.logouts++;
      return new Response(null, { status: 204 });
    }
    if (url === '/api/health') return json({ ok: true, target: 'local' });
    if (url.startsWith('/api/mindmaps')) {
      const method = init?.method ?? 'GET';
      const id = url.split('/')[3];
      const body = (init?.body ? JSON.parse(init.body as string) : {}) as { id: string; name: string; nodes: MindNode[]; version: number };
      if (method === 'GET') {
        if (api.failReads) return json({}, 500);
        if (!id) return json({ maps: Object.values(api.maps).map((m) => ({ id: m.id, name: m.name, updatedAt: '2026-12-14T00:00:00.000Z' })) });
        return api.maps[id] ? json({ map: api.maps[id] }) : json({}, 404);
      }
      if (api.failWrites) return json({}, 500);
      if (api.createError) return json({ error: api.createError }, 409);
      if (method === 'DELETE') {
        delete api.maps[id];
        return new Response(null, { status: 204 });
      }
      if (method === 'POST') {
        const map = (api.maps[body.id] ??= { id: body.id, name: body.name, nodes: [], version: 1 });
        return json({ map }, 201);
      }
      api.mapSaves.push(id);
      if (new TextEncoder().encode(init!.body as string).length > 600_000) return json({}, 413);
      if (!api.maps[id]) return json({}, 404);
      if (api.maps[id].version !== body.version) return json({ error: 'Bản vẽ đã được sửa ở nơi khác.' }, 409);
      api.maps[id] = { id, name: body.name, nodes: body.nodes, version: body.version + 1 };
      return json({ version: body.version + 1 });
    }
    if (url.startsWith('/api/notes')) {
      const { pathname, searchParams } = new URL(url, 'http://localhost');
      const method = init?.method ?? 'GET';
      const [, , , first, second] = pathname.split('/');
      const body = (init?.body ? JSON.parse(init.body as string) : {}) as {
        id: string;
        parentId: string | null;
        folderId: string | null;
        name: string;
        title: string;
        content: RichDoc;
        version: number;
      };
      if (method === 'GET' && api.failReads) return json({}, 500);
      if (method !== 'GET') {
        if (api.failWrites) return json({}, 500);
        if (api.createError) return json({ error: api.createError }, 409);
      }
      const stamp = () => new Date(Date.UTC(2026, 11, 15, 0, 0, ++writes)).toISOString();
      const gone = new Response(null, { status: 204 });
      if (first === 'folders') {
        const folder = api.noteFolders.find((f) => f.id === second);
        if (method === 'GET') {
          const noteCount = (id: string) => Object.values(api.notes).filter((n) => n.folderId === id).length;
          return json({ folders: api.noteFolders.map((f) => ({ ...f, noteCount: noteCount(f.id) })) });
        }
        if (method === 'POST') {
          api.noteFolders = [...api.noteFolders, { id: body.id, parentId: body.parentId, name: body.name }];
          return json({ folder: body }, 201);
        }
        if (method === 'DELETE') {
          const removed = [second];
          for (let i = 0; i < removed.length; i++) removed.push(...api.noteFolders.filter((f) => f.parentId === removed[i]).map((f) => f.id));
          api.noteFolders = api.noteFolders.filter((f) => !removed.includes(f.id));
          for (const [id, note] of Object.entries(api.notes)) if (note.folderId && removed.includes(note.folderId)) delete api.notes[id];
          return gone;
        }
        if (!folder) return json({}, 404);
        api.noteFolders = api.noteFolders.map((f) =>
          f.id === second ? { ...f, ...('name' in body ? { name: body.name } : {}), ...('parentId' in body ? { parentId: body.parentId } : {}) } : f,
        );
        return gone;
      }
      if (!first) {
        if (method === 'GET') {
          const wanted = searchParams.get('folder');
          const list = Object.entries(api.notes)
            .filter(([, n]) => (n.folderId ?? 'root') === wanted)
            .map(([id, n]) => ({ id, title: n.title, updatedAt: n.updatedAt }))
            .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
          return json({ notes: list });
        }
        const note = (api.notes[body.id] ??= { title: '', content: EMPTY_DOC, folderId: body.folderId, version: 1, updatedAt: stamp() });
        const { updatedAt: _, ...created } = note;
        return json({ note: created }, 201);
      }
      const note = api.notes[first];
      if (method === 'DELETE') {
        delete api.notes[first];
        return gone;
      }
      if (method === 'PUT') {
        api.noteSaves.push(first);
        if (new TextEncoder().encode(JSON.stringify(body.content)).length > 200_000) return json({}, 413);
      }
      if (!note) return json({}, 404);
      if (method === 'GET') {
        const { updatedAt: _, ...found } = note;
        return json({ note: found });
      }
      if (method === 'PATCH') {
        api.notes[first] = { ...note, folderId: body.folderId };
        return gone;
      }
      if (note.version !== body.version) return json({ error: 'Note đã được sửa ở nơi khác.' }, 409);
      api.notes[first] = { ...note, title: body.title, content: body.content, version: note.version + 1, updatedAt: stamp() };
      return json({ version: note.version + 1 });
    }
    if (url.startsWith('/api/today')) {
      const method = init?.method ?? 'GET';
      if (method === 'GET') return json({ itemIds: api.today });
      if (api.todayFails) return json({}, 500);
      if (url === '/api/today/order') {
        api.today = (JSON.parse(String(init?.body)) as { itemIds: string[] }).itemIds;
        return new Response(null, { status: 204 });
      }
      const id = url.split('/').pop()!;
      api.today = [...api.today.filter((other) => other !== id), ...(method === 'PUT' ? [id] : [])];
      return new Response(null, { status: 204 });
    }
    if (url.startsWith('/api/holidays')) {
      const method = init?.method ?? 'GET';
      if (method === 'GET') return api.failReads ? json({}, 500) : json({ holidays: api.holidays });
      if (method === 'DELETE') {
        api.holidays = api.holidays.filter((h) => h.date !== url.split('/').pop());
        return new Response(null, { status: 204 });
      }
      const { from, to, name } = JSON.parse(String(init?.body));
      const added = holidayDates(from, to).map((date) => ({ date, name }));
      api.holidays = [...api.holidays, ...added];
      return json({ holidays: added });
    }
    if (url.startsWith('/api/users')) {
      const method = init?.method ?? 'GET';
      api.userCalls.push(`${method} ${url}`);
      const [, , , id, action] = url.split('/');
      const body = (init?.body ? JSON.parse(init.body as string) : {}) as {
        username: string;
        role: string;
        active: boolean;
        itemIds: string[];
        modules: string[];
        password: string;
      };
      if (method === 'GET') {
        if (api.failReads) return json({}, 500);
        if (id === 'containers') return json({ containers: FAKE_CONTAINERS });
        if (action === 'grants') return json({ itemIds: api.grants[id] ?? [], modules: api.modules[id] ?? MODULE_IDS });
        return json({ users: api.users });
      }
      if (api.userError) return json({ error: api.userError }, 409);
      if (method === 'POST' && !id) {
        const user = { id: `u${api.users.length + 1}`, ...body };
        api.users = [...api.users, user];
        return json({ user }, 201);
      }
      if (method === 'PATCH') {
        api.users = api.users.map((user) => (user.id === id ? { id, ...body } : user));
        return json({ user: { id, ...body } });
      }
      if (method === 'DELETE') api.users = api.users.filter((user) => user.id !== id);
      if (action === 'grants') {
        api.grants = { ...api.grants, [id]: body.itemIds };
        api.modules = { ...api.modules, [id]: body.modules };
      }
      if (action === 'password') api.userPasswords[id] = body.password;
      return new Response(null, { status: 204 });
    }
    if (url.startsWith('/api/recurring')) {
      const { pathname, searchParams } = new URL(url, 'http://localhost');
      const method = init?.method ?? 'GET';
      api.recurringCalls.push(`${method} ${pathname}`);
      const [, , , taskId, , date] = pathname.split('/');
      if (method === 'GET') {
        api.recurringReads++;
        if (api.failReads) return json({}, 500);
        const from = searchParams.get('from') ?? '';
        const to = searchParams.get('to') ?? '';
        const marks: Record<string, string[]> = {};
        for (const key of api.recurringMarks.slice().sort()) {
          const [id, day] = key.split('@');
          if (day >= from && day <= to) (marks[id] ??= []).push(day);
        }
        return json({ tasks: Object.values(api.recurring), marks });
      }
      await api.recurringHold;
      if (api.failWrites) return json({}, 500);
      if (api.createError) return json({ error: api.createError }, 409);
      if (method === 'POST' && !taskId) {
        const task = JSON.parse(init!.body as string) as RecurringTask;
        const existing = api.recurring[task.id];
        if (!existing) api.recurring[task.id] = task;
        return json({ task: existing ?? task }, existing ? 200 : 201);
      }
      if (!api.recurring[taskId] && method !== 'DELETE') return json({ error: 'Việc không còn tồn tại.' }, 409);
      if (method === 'PATCH') {
        api.recurring[taskId] = { ...api.recurring[taskId], ...(JSON.parse(init!.body as string) as object) };
        return json({ task: api.recurring[taskId] });
      }
      if (method === 'DELETE' && date) {
        api.recurringMarks = api.recurringMarks.filter((key) => key !== `${taskId}@${date}`);
        return new Response(null, { status: 204 });
      }
      if (method === 'DELETE') {
        delete api.recurring[taskId];
        api.recurringMarks = api.recurringMarks.filter((key) => !key.startsWith(`${taskId}@`));
        return new Response(null, { status: 204 });
      }
      if (method === 'PUT' && date) {
        if (!api.recurringMarks.includes(`${taskId}@${date}`)) api.recurringMarks.push(`${taskId}@${date}`);
        return new Response(null, { status: 204 });
      }
    }
    if (url.startsWith('/api/checkins')) {
      const { pathname, searchParams } = new URL(url, 'http://localhost');
      const method = init?.method ?? 'GET';
      if (method === 'GET' && pathname === '/api/checkins/today') {
        api.checkinTodayReads++;
        if (api.failReads) return json({}, 500);
        const since = Date.parse(searchParams.get('since') ?? '');
        const counts: Record<string, number> = {};
        for (const row of api.checkins) if (Date.parse(row.at) >= since) counts[row.itemId] = (counts[row.itemId] ?? 0) + 1;
        return json({ counts });
      }
      if (method === 'GET' && pathname === '/api/checkins/range') {
        api.checkinRangeReads.push(url);
        if (api.failReads) return json({}, 500);
        const from = Date.parse(searchParams.get('from') ?? '');
        const to = Date.parse(searchParams.get('to') ?? '');
        const rows = api.checkins
          .filter((row) => Date.parse(row.at) >= from && Date.parse(row.at) < to)
          .sort((a, b) => Date.parse(b.at) - Date.parse(a.at) || b.id - a.id);
        return json({ rows, truncated: api.checkinRangeTruncated });
      }
      if (method === 'GET') {
        if (api.failReads) return json({}, 500);
        const own = api.checkins.filter((row) => row.itemId === searchParams.get('item')).sort((a, b) => b.id - a.id);
        return json({ rows: own.slice(0, 200).map(({ id, at, note }) => ({ id, at, note })), total: own.length });
      }
      if (method === 'POST') {
        const { itemId, note } = JSON.parse(init!.body as string) as { itemId: string; note: string };
        api.checkinPosts.push({ itemId, note });
        await api.checkinHold;
        if (api.failWrites) return json({}, 500);
        if (api.createError) return json({ error: api.createError }, 409);
        if (!Object.hasOwn(api.items, itemId)) return json({ error: 'Mục không còn tồn tại.' }, 409);
        const row = { id: api.checkins.reduce((max, r) => Math.max(max, r.id), 0) + 1, itemId, at: new Date().toISOString(), note };
        api.checkins.push(row);
        return json({ checkin: { id: row.id, at: row.at, note: row.note } }, 201);
      }
      if (method === 'DELETE') {
        const id = Number(pathname.split('/').at(-1));
        api.checkinDeletes.push(id);
        await api.checkinHold;
        if (api.failWrites) return json({}, 500);
        api.checkins = api.checkins.filter((row) => row.id !== id);
        return new Response(null, { status: 204 });
      }
    }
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
      const { changes } = JSON.parse(init!.body as string) as { changes: Change[] };
      api.sent.push(changes);
      if (api.failWrites) return json({}, 500);
      const creates = changes.filter((change) => change.op === 'create');
      if (creates.length === 0) return json({ moved: api.moved });
      if (api.createError) return json({ error: api.createError }, 409);
      const created = creates.map(({ id, rank }, index) => ({ id, uid: 9000 + index, no: 90 + index, rank }));
      return json({ moved: api.moved, created });
    }
    return json({}, 404);
  });
  queue.clear();
  resetMaps();
  resetNotes();
  resetFolders();
  useSession.setState({ status: 'in', user: FAKE_USER, relogin: false, passwordChanging: false });
  useData.setState({ items, undo: null, loadState: 'ready' });
  useToday.setState({ ids: [] });
  return api;
}
