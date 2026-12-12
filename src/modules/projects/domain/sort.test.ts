import { describe, expect, it } from 'vitest';
import { nextSort, sortTree } from './sort';
import { buildTree } from './tree';
import type { Item, Items } from './types';

const item = (id: string, parentId: string | null, start: string, extra: Partial<Item> = {}): Item => ({
  id,
  type: parentId ? 'task' : 'epic',
  parentId,
  name: id,
  description: '',
  start,
  end: '2026-12-31',
  status: 'todo',
  ...extra,
});
const items: Items = Object.fromEntries(
  [
    item('e1', null, '2026-05-01'),
    item('a', 'e1', '2026-05-09', { name: 'Đo' }),
    item('b', 'e1', '2026-05-02', { name: 'Dán', status: 'done' }),
    item('e2', null, '2026-03-01'),
    item('c', 'e2', '2026-03-05', { name: 'Ấm' }),
    item('d', 'e2', '2026-03-01', { name: 'Ăn' }),
  ].map((i) => [i.id, i]),
);
const tree = buildTree(items);

describe('sort ở Danh sách', () => {
  it('bấm một cột đi vòng tăng → giảm → bỏ; bấm cột khác bắt đầu lại từ tăng', () => {
    expect(nextSort(null, 'start')).toEqual({ key: 'start', dir: 'asc' });
    expect(nextSort({ key: 'start', dir: 'asc' }, 'start')).toEqual({ key: 'start', dir: 'desc' });
    expect(nextSort({ key: 'start', dir: 'desc' }, 'start')).toBeNull();
    expect(nextSort({ key: 'start', dir: 'desc' }, 'name')).toEqual({ key: 'name', dir: 'asc' });
  });

  it('sort trong từng nhóm cùng cha, đệ quy; không đổi cây gốc', () => {
    const sorted = sortTree(tree, { key: 'start', dir: 'asc' });
    expect(sorted.rootIds).toEqual(['e2', 'e1']);
    expect(sorted.byId.e1.childIds).toEqual(['b', 'a']);
    expect(sorted.byId.e2.childIds).toEqual(['d', 'c']);
    expect(tree.rootIds).toEqual(['e1', 'e2']);
    expect(tree.byId.e1.childIds).toEqual(['a', 'b']);
    expect(sortTree(tree, { key: 'start', dir: 'desc' }).rootIds).toEqual(['e1', 'e2']);
    expect(sortTree(tree, null)).toBe(tree);
  });

  it('tên theo bảng chữ cái tiếng Việt; trạng thái theo thứ tự của ứng dụng', () => {
    expect(sortTree(tree, { key: 'name', dir: 'asc' }).byId.e2.childIds).toEqual(['d', 'c']);
    expect(sortTree(tree, { key: 'name', dir: 'asc' }).byId.e1.childIds).toEqual(['b', 'a']);
    expect(sortTree(tree, { key: 'status', dir: 'desc' }).byId.e1.childIds).toEqual(['b', 'a']);
  });

  it('ô trống luôn nằm cuối, cả hai chiều', () => {
    const gaps = buildTree({ ...items, a: { ...items.a, end: undefined } as unknown as Item });
    for (const dir of ['asc', 'desc'] as const) {
      expect(sortTree(gaps, { key: 'days', dir }).byId.e1.childIds).toEqual(['b', 'a']);
    }
  });
});
