import { act } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { resetStore, type FakeApi } from '../../../test/api';
import { createSeed } from '../domain/seed';
import { logoutGuard } from '../../../shared/auth/logout';
import { useSession } from '../../../shared/auth/session';
import { queue, useData } from './data';
import { clearDrafts, useDrafts } from './drafts';

const state = () => useData.getState();
const LEAF = 's1-p1-e1-t3-u1';
const TASK = 's1-p1-e1-t1';
const wait = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms));
let api: FakeApi;

beforeEach(() => {
  vi.useFakeTimers();
  api = resetStore();
});
afterEach(() => {
  queue.clear();
  vi.useRealTimers();
});

describe('ghi qua hàng đợi', () => {
  it('đổi dữ liệu ngay, gửi đúng gói sau 5 giây', async () => {
    void state().update(LEAF, { status: 'pending' });
    expect(state().items[LEAF].status).toBe('pending');
    expect(api.sent).toEqual([]);
    await wait(5000);
    expect(api.sent).toEqual([[{ op: 'patch', id: LEAF, fields: { status: 'pending', progress: 99 } }]]);
    expect(queue.status().state).toBe('saved');
  });

  it('lưu chữ gửi ngay và báo thành công', async () => {
    const saved = state().updateText(LEAF, { name: 'Tên mới' });
    await wait(0);
    await expect(saved).resolves.toBe(true);
    expect(api.sent).toHaveLength(1);
  });

  it('mọi thao tác ghi đều được đưa vào hàng', async () => {
    state().setDates(LEAF, '2027-01-01', '2027-01-02');
    state().shift('s2', 1);
    // Task còn việc mở thì mới bật được Urgent.
    state().setUrgent('s1-p1-e1-t3', true);
    state().setSubtreeStatus('s1-p2', 'cancelled');
    await wait(5000);
    const ids = new Set(api.sent[0].map((c) => c.id));
    expect([LEAF, 's2', 's1-p1-e1-t3', 's1-p2'].every((id) => ids.has(id))).toBe(true);
  });

  it('hoàn tác trước khi gửi: dữ liệu cuối cùng bằng ban đầu', async () => {
    const before = state().items;
    state().setSubtreeStatus('s1-p2', 'cancelled');
    state().undoLast();
    expect(state().items).toEqual(before);
    await wait(5000);
    const patch = api.sent[0].find((c) => c.id === 's1-p2-e1-t1-u1');
    expect(patch).toMatchObject({ fields: { status: before['s1-p2-e1-t1-u1'].status } });
  });

  it('nhận số API cấp khi chuyển cha', async () => {
    api.moved = [{ id: TASK, no: 40 }];
    state().move(TASK, 's1-p1-e2');
    expect(state().items[TASK].no).toBe(6);
    await wait(5000);
    expect(state().items[TASK].no).toBe(40);
    expect(state().items['s1-p1-e2'].lastChildNo).toBe(40);
  });
});

describe('lưu lỗi', () => {
  it('trả về dữ liệu của database, bỏ cơ hội hoàn tác, báo lỗi', async () => {
    api.failWrites = true;
    state().setSubtreeStatus('s1-p2', 'cancelled');
    await wait(5000);
    expect(state().items).toEqual(createSeed());
    expect(state().undo).toBeNull();
    expect(queue.status().state).toBe('error');
    expect(api.reads).toBe(1);
  });

  it('không tải lại được thì dùng bản đã xác nhận gần nhất', async () => {
    void state().update(LEAF, { status: 'pending' });
    await wait(5000);
    api.failWrites = true;
    api.failReads = true;
    void state().update(LEAF, { status: 'done' });
    await wait(5000);
    expect(state().items[LEAF].status).toBe('pending');
    expect(state().loadState).toBe('ready');
  });
});

describe('tải dữ liệu', () => {
  it('thành công thì sẵn sàng', async () => {
    useData.setState({ items: {}, loadState: 'loading' });
    await act(() => state().load());
    expect(state().loadState).toBe('ready');
    expect(state().items).toEqual(createSeed());
  });

  it('lỗi khi chưa có dữ liệu thì báo lỗi, không dựng dữ liệu giả', async () => {
    api.failReads = true;
    useData.setState({ items: {}, loadState: 'loading' });
    await act(() => state().load());
    expect(state().loadState).toBe('error');
    expect(state().items).toEqual({});
  });

  it('không ghi dữ liệu dự án vào localStorage', async () => {
    void state().update(LEAF, { status: 'pending' });
    await wait(5000);
    expect(localStorage.getItem('mypm-data')).toBeNull();
  });
});

describe('rời trang', () => {
  const hide = (hidden: boolean) => {
    vi.spyOn(document, 'visibilityState', 'get').mockReturnValue(hidden ? 'hidden' : 'visible');
    document.dispatchEvent(new Event('visibilitychange'));
  };
  const unload = () => {
    const event = new Event('beforeunload', { cancelable: true });
    window.dispatchEvent(event);
    return event.defaultPrevented;
  };

  it('còn thay đổi chờ thì trình duyệt cảnh báo; lưu xong thì không', async () => {
    expect(unload()).toBe(false);
    void state().update(LEAF, { status: 'pending' });
    expect(unload()).toBe(true);
    await wait(5000);
    expect(unload()).toBe(false);
  });

  it('ẩn tab thì gửi ngay', async () => {
    void state().update(LEAF, { status: 'pending' });
    hide(true);
    await wait(0);
    expect(api.sent).toHaveLength(1);
  });

  it('quay lại tab khi không còn thay đổi chờ thì tải lại', async () => {
    api.items = { ...api.items, [LEAF]: { ...api.items[LEAF], name: 'Sửa ở nơi khác' } };
    hide(false);
    await wait(0);
    expect(state().items[LEAF].name).toBe('Sửa ở nơi khác');
  });

  it('còn thay đổi chờ thì không tải lại đè lên', async () => {
    void state().update(LEAF, { status: 'pending' });
    hide(false);
    await wait(0);
    expect(api.reads).toBe(0);
    expect(state().items[LEAF].status).toBe('pending');
  });

  it('sửa trong lúc đang tải lại thì thay đổi đó được giữ', async () => {
    const loading = state().load();
    void state().update(LEAF, { status: 'pending' });
    await act(() => loading);
    expect(state().items[LEAF].status).toBe('pending');
  });
});

describe('hết phiên', () => {
  const signIn = async () => {
    api.signedIn = true;
    act(() => useSession.setState({ status: 'in' }));
    await wait(0);
  };
  beforeEach(() => clearDrafts());

  it('401 khi ghi: giữ màn hình, không bỏ thay đổi; đăng nhập lại thì gửi tiếp', async () => {
    api.signedIn = false;
    void state().update(LEAF, { status: 'pending' });
    await wait(5000);
    expect(useSession.getState().status).toBe('out');
    expect(state().items[LEAF].status).toBe('pending');
    expect(queue.status()).toMatchObject({ state: 'paused', count: 1 });
    expect(api.sent).toEqual([]);

    await signIn();
    expect(api.sent).toEqual([[{ op: 'patch', id: LEAF, fields: { status: 'pending', progress: 99 } }]]);
    expect(queue.status().state).toBe('saved');
  });

  it('chữ đã bấm Save được gửi sau khi đăng nhập lại, bản nháp tự hết', async () => {
    api.signedIn = false;
    useDrafts.getState().edit(LEAF, 'name', 'Tên khi hết phiên');
    const saved = useDrafts.getState().save(LEAF);
    await wait(0);
    expect(useDrafts.getState().drafts[LEAF]?.name).toBe('Tên khi hết phiên');
    await signIn();
    await expect(saved).resolves.toBe(true);
    expect(useDrafts.getState().drafts[LEAF]).toBeUndefined();
  });

  it('401 khi tạo mục: báo lỗi, không thêm mục', async () => {
    api.signedIn = false;
    const before = state().items;
    const result = state().create({
      id: 'n-x',
      parentId: TASK,
      name: 'Mới',
      description: '',
      start: '2026-10-01',
      end: '2026-10-02',
      status: 'todo',
      urgent: false,
    });
    await wait(0);
    await expect(result).resolves.toMatchObject({ ok: false });
    expect(state().items).toEqual(before);
  });

  it('trước khi đăng xuất gửi hết phần đang chờ', async () => {
    void state().update(LEAF, { status: 'pending' });
    const flushed = logoutGuard.flush();
    await wait(0);
    await expect(flushed).resolves.toBe(true);
    expect(api.sent).toHaveLength(1);
  });

  it('không gửi được thì báo để chưa đăng xuất', async () => {
    api.signedIn = false;
    void state().update(LEAF, { status: 'pending' });
    const flushed = logoutGuard.flush();
    await wait(0);
    await expect(flushed).resolves.toBe(false);
  });

  it('báo còn chữ chưa lưu và bỏ được', () => {
    expect(logoutGuard.hasUnsaved()).toBe(false);
    useDrafts.getState().edit(LEAF, 'name', 'Chưa lưu');
    expect(logoutGuard.hasUnsaved()).toBe(true);
    logoutGuard.discard();
    expect(logoutGuard.hasUnsaved()).toBe(false);
  });
});

describe('thêm nhanh (create)', () => {
  it('tải lại khi create còn chờ thì node vẫn còn', async () => {
    const id = state().createQuick(TASK)!;
    await state().load();
    expect(state().items[id]).toMatchObject({ parentId: TASK, type: 'subtask', name: 'Subtask mới' });
  });

  it('lưu lỗi mạng thì giữ node; có mạng lại thì gửi đúng gói', async () => {
    api.down = true;
    const id = state().createQuick(TASK)!;
    await wait(15000);
    expect(queue.status()).toMatchObject({ state: 'error', count: 1 });
    expect(state().items[id]).toBeDefined();
    api.down = false;
    window.dispatchEvent(new Event('online'));
    await wait(0);
    expect(api.sent).toHaveLength(1);
    expect(api.sent[0][0]).toMatchObject({ op: 'create', id });
    expect(state().items[id]).toMatchObject({ uid: 9000, no: 90 });
  });
});
