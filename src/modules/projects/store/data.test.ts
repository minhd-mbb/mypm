import { beforeEach, describe, expect, it } from 'vitest';
import { buildTree, progressPercent } from '../domain/tree';
import { queue, useData } from './data';
import { resetStore } from '../../../test/api';

const state = () => useData.getState();
const EPIC = 's1-p1-e1';
const LEAF = 's1-p1-e2-t1-u1';

beforeEach(() => {
  resetStore();
});

describe('hoàn tác', () => {
  it('chuyển nhánh rồi hoàn tác trả lại như cũ', () => {
    const before = state().items;
    state().setSubtreeStatus(EPIC, 'cancelled');
    expect(state().items[`${EPIC}-t1-u1`].status).toBe('cancelled');
    expect(state().undo).toMatchObject({ status: 'cancelled' });
    expect(state().undo!.changed).toBeGreaterThan(0);
    state().undoLast();
    expect(state().items).toEqual(before);
    expect(state().undo).toBeNull();
  });

  it('mỗi lần chuyển có mã hoàn tác mới', () => {
    state().setSubtreeStatus(EPIC, 'cancelled');
    const first = state().undo!.id;
    state().setSubtreeStatus(EPIC, 'todo');
    expect(state().undo!.id).toBeGreaterThan(first);
  });

  it('không có gì đổi thì không đặt hoàn tác', () => {
    state().setSubtreeStatus(EPIC, 'cancelled');
    state().dismissUndo();
    state().setSubtreeStatus(EPIC, 'cancelled');
    expect(state().undo).toBeNull();
  });

  it.each([
    ['sửa tên', () => state().update(LEAF, { name: 'Tên mới' })],
    ['đặt ngày', () => state().setDates(LEAF, '2026-09-01', '2026-09-03')],
    ['dời nhánh', () => state().shift('s2', 1)],
    ['chuyển cha', () => state().move(LEAF, 's1-p1-e2-t2')],
    ['bật Urgent', () => state().setUrgent(LEAF, true)],
  ])('sau khi %s thì không còn hoàn tác', (_, change) => {
    state().setSubtreeStatus(EPIC, 'cancelled');
    change();
    const after = state().items;
    expect(state().undo).toBeNull();
    state().undoLast();
    expect(state().items).toBe(after);
  });
});

describe('% hoàn thành', () => {
  const percent = (id: string) => progressPercent(buildTree(state().items).byId[id]);

  it('đặt % đổi cả trạng thái và đưa vào hàng đợi', () => {
    state().update(LEAF, { status: 'todo' });
    state().setProgress(LEAF, 40);
    expect(state().items[LEAF]).toMatchObject({ status: 'in_progress', progress: 40 });
    expect(queue.changes()).toContainEqual({
      op: 'patch',
      id: LEAF,
      fields: expect.objectContaining({ progress: 40, status: 'in_progress' }),
    });
  });

  it('chọn Done ở mục lá thì thành 100%', () => {
    state().update(LEAF, { status: 'done' });
    expect([percent(LEAF), state().items[LEAF].progress]).toEqual([100, 100]);
  });

  it('đặt % cho mục cha không làm gì và giữ cơ hội hoàn tác', () => {
    state().setSubtreeStatus(EPIC, 'cancelled');
    const { items, undo } = state();
    state().setProgress('s1', 50);
    expect(state().items).toBe(items);
    expect(state().undo).toBe(undo);
  });

  it('xóa mục lá rồi hoàn tác thì % mục cha như cũ', () => {
    const task = 's1-p1-e2-t1';
    state().update(LEAF, { status: 'done' });
    const before = [percent(task), state().items[task].progress];
    state().removeLater(LEAF);
    state().undoLast();
    expect([percent(task), state().items[task].progress]).toEqual(before);
  });
});

describe('bảo vệ và lưu trữ', () => {
  it('không đặt được trạng thái trực tiếp cho mục cha', () => {
    const before = state().items.s1.status;
    state().update('s1', { status: 'done', name: 'Mới' });
    expect(state().items.s1.status).toBe(before);
    expect(state().items.s1.name).toBe('Mới');
  });


});
