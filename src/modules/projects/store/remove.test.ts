import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { resetStore, type FakeApi } from '../../../test/api';
import { undoMessage } from '../components/undo';
import type { NewItem } from '../domain/changes';
import { buildTree } from '../domain/tree';
import { queue, useData } from './data';

const state = () => useData.getState();
const TASK = 's1-p1-e1-t1';
const LEAF = `${TASK}-u2`;
const other = 's1-p1-e2-t1-u1';
const children = () => buildTree(state().items).byId[TASK].childIds;
const input: NewItem = {
  id: 'n-moi',
  parentId: TASK,
  name: 'Mục mới',
  description: '',
  start: '2026-10-01',
  end: '2026-10-02',
  status: 'todo',
  urgent: false,
};

let api: FakeApi;
beforeEach(() => {
  api = resetStore();
});

describe('xóa Subtask, hoãn 10 giây', () => {
  it('ẩn ngay trên màn hình nhưng chưa gửi, có Hoàn tác', () => {
    const name = state().items[LEAF].name;
    state().removeLater(LEAF);
    expect(state().items[LEAF]).toBeUndefined();
    expect(queue.changes()).toEqual([]);
    expect(undoMessage(state().undo!)).toBe(`Đã xóa “${name}”.`);
  });

  it('hoàn tác trả đúng dữ liệu và thứ tự, không gửi gì', () => {
    const before = state().items;
    const order = children();
    state().removeLater(LEAF);
    state().undoLast();
    expect(state().items).toEqual(before);
    expect(children()).toEqual(order);
    expect(queue.changes()).toEqual([]);
    expect(state().undo).toBeNull();
  });

  it('hết thời gian hoặc đóng thông báo thì xóa trong database ngay, không chờ thêm', () => {
    state().removeLater(LEAF);
    state().dismissUndo();
    expect(api.sent.flat()).toContainEqual({ op: 'delete', id: LEAF });
    expect(state().items[LEAF]).toBeUndefined();
  });

  it.each([
    ['sửa trạng thái', () => state().update(other, { status: 'done' })],
    ['đổi cả nhánh', () => state().setSubtreeStatus('s2', 'cancelled')],
    ['đổi ngày', () => state().setDates(other, '2026-09-01', '2026-09-02')],
    ['xóa mục khác', () => state().removeLater(`${TASK}-u3`)],
  ])('%s khi đang chờ thì xóa thật trước', (_, change) => {
    state().removeLater(LEAF);
    change();
    expect(api.sent.flat()).toContainEqual({ op: 'delete', id: LEAF });
    state().undoLast();
    expect(state().items[LEAF]).toBeUndefined();
  });

  it('tải lại dữ liệu trong lúc chờ không làm mục hiện lại', async () => {
    state().removeLater(LEAF);
    await state().load();
    expect(state().items[LEAF]).toBeUndefined();
    expect(state().undo?.kind).toBe('delete');
  });

  it('ẩn trang thì gửi ngay', async () => {
    state().removeLater(LEAF);
    Object.defineProperty(document, 'visibilityState', { configurable: true, value: 'hidden' });
    document.dispatchEvent(new Event('visibilitychange'));
    await vi.waitFor(() => expect(api.sent.flat()).toContainEqual({ op: 'delete', id: LEAF }));
    Object.defineProperty(document, 'visibilityState', { configurable: true, value: 'visible' });
  });

  it('lưu lỗi thì mục hiện lại', async () => {
    api.failWrites = true;
    state().removeLater(LEAF);
    state().dismissUndo();
    await queue.flush();
    await vi.waitFor(() => expect(state().items[LEAF]).toBeDefined());
  });
});

describe('xóa sau khi xác nhận', () => {
  it('xóa cả nhánh, gửi ngay, không hoàn tác', async () => {
    state().remove(TASK);
    expect(state().items[TASK]).toBeUndefined();
    expect(state().items[LEAF]).toBeUndefined();
    expect(state().undo).toBeNull();
    await vi.waitFor(() => expect(api.sent.flat()).toContainEqual({ op: 'delete', id: TASK }));
  });

  it('Space cuối cùng không xóa được', () => {
    state().remove('s2');
    const before = state().items;
    state().remove('s1');
    expect(state().items).toBe(before);
  });
});

describe('tạo mục', () => {
  afterEach(() => vi.restoreAllMocks());

  it('chỉ hiện sau khi database nhận', async () => {
    const result = state().create(input);
    expect(state().items['n-moi']).toBeUndefined();
    await expect(result).resolves.toEqual({ ok: true });
    expect(state().items['n-moi']).toMatchObject({ type: 'subtask', no: 99, uid: 9999 });
    expect(children().at(-1)).toBe('n-moi');
    expect(state().items[TASK].lastChildNo).toBe(99);
  });

  it('gửi các thay đổi đang chờ trước khi tạo', async () => {
    state().setDates(other, '2027-01-01', '2027-01-02');
    await state().create(input);
    expect(api.sent.flat()).toHaveLength(1);
    expect(api.created).toEqual([input]);
  });

  it('API từ chối thì trả lý do, không thêm gì', async () => {
    api.createError = 'Key đã được dùng.';
    await expect(state().create(input)).resolves.toEqual({ ok: false, error: 'Key đã được dùng.' });
    expect(state().items['n-moi']).toBeUndefined();
  });

  it('mất kết nối thì báo chung', async () => {
    api.down = true;
    await expect(state().create(input)).resolves.toEqual({ ok: false, error: 'Chưa lưu được. Kiểm tra kết nối rồi thử lại.' });
  });
});
