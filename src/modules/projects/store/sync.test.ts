import { act } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { resetStore, type FakeApi } from '../../../test/api';
import { createSeed } from '../domain/seed';
import { queue, useData } from './data';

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
    expect(api.sent).toEqual([[{ op: 'patch', id: LEAF, fields: { status: 'pending' } }]]);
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
    state().undoStatus();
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
