import { describe, expect, it } from 'vitest';
import { filterTree, isFiltering, matchesFilter, NO_FILTER, toggleStatus, type StatusFilter } from './filter';
import { buildTree } from './tree';
import type { Item, Items, Status } from './types';

const item = (id: string, parentId: string | null, status: Status = 'todo', urgent?: boolean): Item => ({
  id,
  type: parentId ? 'task' : 'epic',
  parentId,
  name: id,
  description: '',
  start: '2026-01-01',
  end: '2026-01-02',
  status,
  ...(urgent ? { urgent } : {}),
});
const items: Items = Object.fromEntries(
  [
    item('e', null),
    item('t1', 'e'),
    item('a', 't1', 'done'),
    item('b', 't1', 'todo', true),
    item('t2', 'e', 'pending'),
    item('other', null, 'cancelled'),
  ].map((i) => [i.id, i]),
);
const tree = buildTree(items);
const filter = (statuses: Status[] = [], urgent = false): StatusFilter => ({ statuses, urgent });
const result = (f: StatusFilter, roots = tree.rootIds) => {
  const found = filterTree(tree, roots, f)!;
  return { matched: [...found.matched].sort(), context: [...found.context].sort() };
};

describe('bộ lọc', () => {
  it('không chọn gì thì không lọc', () => {
    expect(isFiltering(NO_FILTER)).toBe(false);
    expect(filterTree(tree, tree.rootIds, NO_FILTER)).toBeNull();
  });

  it('bật rồi tắt một trạng thái', () => {
    const on = toggleStatus(NO_FILTER, 'done');
    expect(on.statuses).toEqual(['done']);
    expect(toggleStatus(on, 'done').statuses).toEqual([]);
  });

  it('mục khớp kèm cấp cha làm ngữ cảnh', () => {
    expect(result(filter(['done']))).toEqual({ matched: ['a'], context: ['e', 't1'] });
  });

  it('nhiều trạng thái thì khớp một trong số đó', () => {
    expect(result(filter(['done', 'pending']))).toEqual({ matched: ['a', 't2'], context: ['e', 't1'] });
  });

  it('cha khớp theo trạng thái đang hiển thị', () => {
    expect(result(filter(['in_progress']))).toEqual({ matched: ['e', 't1'], context: [] });
  });

  it('cha chỉ có con Urgent thì không khớp, chỉ là ngữ cảnh', () => {
    expect(matchesFilter(tree.byId.t1, filter([], true))).toBe(false);
    expect(result(filter([], true))).toEqual({ matched: ['b'], context: ['e', 't1'] });
  });

  it('trạng thái và Urgent phải cùng đúng', () => {
    expect(result(filter(['todo'], true)).matched).toEqual(['b']);
    expect(result(filter(['done'], true))).toEqual({ matched: [], context: [] });
  });

  it('chỉ xét trong các gốc được đưa vào', () => {
    expect(result(filter(['cancelled']), ['e'])).toEqual({ matched: [], context: [] });
  });
});
