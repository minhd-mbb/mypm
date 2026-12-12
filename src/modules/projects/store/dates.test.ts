import { beforeEach, describe, expect, it } from 'vitest';
import { resetStore } from '../../../test/api';
import { undoMessage } from '../components/undo';
import { buildTree } from '../domain/tree';
import { queue, useData } from './data';

const state = () => useData.getState();
const EPIC = 's1-p1-e1';
const LEAF = 's1-p1-e2-t1-u1';
const node = (id: string) => buildTree(state().items).byId[id];

beforeEach(() => {
  resetStore();
});

describe('sửa ngày mục cha', () => {
  it('co giãn thì có Hoàn tác nêu số mục cấp dưới, hoàn tác trả đúng ngày cũ', () => {
    const before = state().items;
    state().setDuration(EPIC, 10);
    expect(node(EPIC).end).not.toBe(buildTree(before).byId[EPIC].end);
    const undo = state().undo!;
    expect(undo.kind).toBe('dates');
    expect(undoMessage(undo)).toBe(`Đã co giãn ngày của ${undo.changed} mục cấp dưới.`);
    expect(undo.changed).toBeGreaterThan(1);
    state().undoLast();
    expect(state().items).toEqual(before);
    expect(state().undo).toBeNull();
  });

  it('mọi mục bị co giãn đi vào hàng đợi lưu', () => {
    state().setDates(EPIC, '2027-01-01', '2027-01-10');
    expect(queue.changes()).toHaveLength(state().undo!.changed);
    expect(queue.changes().every((c) => c.op === 'patch' && ('start' in c.fields || 'end' in c.fields))).toBe(true);
  });

  it('đổi mục lá không có Hoàn tác', () => {
    state().setDuration(LEAF, 3);
    expect(state().undo).toBeNull();
  });

  it('dời cả nhánh vì bắt đầu muộn hơn kết thúc thì không có Hoàn tác', () => {
    const { start, end } = node(EPIC);
    state().setStart(EPIC, '2028-01-01');
    expect(node(EPIC).start).toBe('2028-01-01');
    expect(node(EPIC).end! > end! && start! < end!).toBe(true);
    expect(state().undo).toBeNull();
  });

  it('đổi bắt đầu trong khoảng thì co giãn và có Hoàn tác', () => {
    const { end } = node(EPIC);
    state().setStart(EPIC, end!);
    expect(node(EPIC).start).toBe(end);
    expect(state().undo?.kind).toBe('dates');
  });

  it('không đổi gì thì giữ nguyên cơ hội hoàn tác đang có', () => {
    state().setDuration(EPIC, 10);
    const undo = state().undo;
    state().setDuration(EPIC, 10);
    expect(state().undo).toBe(undo);
  });

  it('thao tác khác sau đó thì không còn hoàn tác', () => {
    state().setDuration(EPIC, 10);
    state().setUrgent(LEAF, true);
    expect(state().undo).toBeNull();
  });
});
