import { describe, expect, it } from 'vitest';
import { branchRange, rowGroup, rowNumbers } from './outline';
import type { ItemType } from './types';

const row = (id: string, type: ItemType, parentId: string | null) => ({ id, type, parentId });

/** Hai Project, các dòng theo thứ tự hiển thị. */
const ALL = [
  row('s', 'space', null),
  row('p1', 'project', 's'),
  row('e1', 'epic', 'p1'),
  row('e2', 'epic', 'p1'),
  row('t1', 'task', 'e2'),
  row('u1', 'subtask', 't1'),
  row('u2', 'subtask', 't1'),
  row('t2', 'task', 'e2'),
  row('p2', 'project', 's'),
  row('e3', 'epic', 'p2'),
];

describe('rowNumbers', () => {
  it('Space, Project để trống; Epic đánh liên tiếp suốt bảng; cấp dưới nối số cha', () => {
    expect(rowNumbers(ALL)).toEqual({
      e1: '1',
      e2: '2',
      t1: '2.1',
      u1: '2.1.1',
      u2: '2.1.2',
      t2: '2.2',
      e3: '3',
    });
  });

  it('đóng một Project thì Epic phía sau được đánh lại', () => {
    const closed = [row('p1', 'project', 's'), row('p2', 'project', 's'), row('e3', 'epic', 'p2')];
    expect(rowNumbers(closed)).toEqual({ e3: '1' });
  });

  it('gốc là Task thì Task là 1, con là 1.1', () => {
    expect(rowNumbers([row('t1', 'task', 'e2'), row('u1', 'subtask', 't1')])).toEqual({ t1: '1', u1: '1.1' });
  });

  it('gốc là Subtask thì là 1', () => {
    expect(rowNumbers([row('u1', 'subtask', 't1')])).toEqual({ u1: '1' });
  });
});

describe('branchRange', () => {
  const rows = [
    { id: 'e', depth: 0, expandable: true },
    { id: 't1', depth: 1, expandable: true },
    { id: 'u1', depth: 2, expandable: false },
    // Đang đóng: có cấp dưới nhưng không dòng nào hiện.
    { id: 't2', depth: 1, expandable: true },
    { id: 't3', depth: 1, expandable: true },
    { id: 'u3', depth: 2, expandable: false },
  ];

  it('gồm dòng đó và mọi cấp dưới đang hiện', () => {
    expect(branchRange(rows, 't1')).toEqual({ from: 1, to: 2 });
    expect(branchRange(rows, 'e')).toEqual({ from: 0, to: 5 });
  });

  it('nhánh ở cuối bảng', () => {
    expect(branchRange(rows, 't3')).toEqual({ from: 4, to: 5 });
  });

  it('nhánh đang đóng thì khung một dòng', () => {
    expect(branchRange(rows, 't2')).toEqual({ from: 3, to: 3 });
  });

  it.each([null, 'u1', 'khong-co'])('không có khung khi chọn %s', (id) => {
    expect(branchRange(rows, id)).toBeNull();
  });
});

describe('rowGroup', () => {
  const rows = [
    { id: 'e', depth: 0 },
    { id: 't1', depth: 1 },
    { id: 'u1', depth: 2 },
    { id: 't2', depth: 1 },
    { id: 't3', depth: 1 },
    { id: 'u3', depth: 2 },
  ];

  it('gồm dòng đó và mọi cấp dưới đang hiện, kể cả khi không có cấp dưới', () => {
    expect(rowGroup(rows, 't1')).toEqual({ from: 1, to: 2 });
    expect(rowGroup(rows, 'u1')).toEqual({ from: 2, to: 2 });
    expect(rowGroup(rows, 't3')).toEqual({ from: 4, to: 5 });
    expect(rowGroup(rows, 'e')).toEqual({ from: 0, to: 5 });
  });

  it('mã lạ thì không có nhóm', () => {
    expect(rowGroup(rows, 'khong-co')).toBeNull();
  });
});
