import { beforeEach, describe, expect, it } from 'vitest';
import { useData } from './data';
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
    state().undoStatus();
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
    state().undoStatus();
    expect(state().items).toBe(after);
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
