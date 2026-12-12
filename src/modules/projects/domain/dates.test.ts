import { describe, expect, it } from 'vitest';
import { duration } from '../../../shared/lib/dates';
import {
  buildTree,
  changeDuration,
  changeStart,
  resizeSubtree,
  restoreDates,
  setRange,
  subtreeIds,
} from './tree';
import type { Item, Items, ItemType, Status } from './types';
import { createSeed } from './seed';

const item = (
  id: string,
  type: ItemType,
  parentId: string | null,
  start: string,
  end: string,
  status: Status = 'todo',
): Item => ({ id, type, parentId, name: id, description: '', start, end, status });
const build = (list: Item[]): Items => Object.fromEntries(list.map((i) => [i.id, i]));
const range = (items: Items, id: string) => {
  const node = buildTree(items).byId[id];
  return `${node.start!.slice(5)}..${node.end!.slice(5)}`;
};

/** Ví dụ trong thiết kế: cha 20/6–29/6, hai con bắt đầu 20/6 và 24/6. */
const example = () =>
  build([
    item('p', 'task', null, '2026-01-01', '2026-01-01'),
    item('c1', 'subtask', 'p', '2026-06-20', '2026-06-23'),
    item('c2', 'subtask', 'p', '2026-06-24', '2026-06-29'),
  ]);

describe('co giãn cấp dưới', () => {
  it('thu ngắn từ đầu theo đúng ví dụ của thiết kế', () => {
    const next = resizeSubtree(example(), 'p', '2026-06-22', '2026-06-29');
    expect(range(next, 'c1')).toBe('06-22..06-24');
    expect(range(next, 'c2')).toBe('06-25..06-29');
    expect(range(next, 'p')).toBe('06-22..06-29');
  });

  it('giãn dài gấp đôi', () => {
    const next = resizeSubtree(example(), 'p', '2026-06-20', '2026-07-09');
    expect(range(next, 'c1')).toBe('06-20..06-27');
    expect(range(next, 'c2')).toBe('06-28..07-09');
  });

  it('cha còn một ngày thì mọi con còn một ngày, chồng lên nhau', () => {
    const next = resizeSubtree(example(), 'p', '2026-06-25', '2026-06-25');
    expect(range(next, 'c1')).toBe('06-25..06-25');
    expect(range(next, 'c2')).toBe('06-25..06-25');
  });

  it('con Cancelled giữ nguyên ngày', () => {
    const items = example();
    items.x = item('x', 'subtask', 'p', '2026-03-01', '2026-03-02', 'cancelled');
    const next = resizeSubtree(items, 'p', '2026-06-22', '2026-06-29');
    expect(next.x).toBe(items.x);
    expect(range(next, 'p')).toBe('06-22..06-29');
  });

  it('mọi con đều Cancelled thì co giãn tất cả', () => {
    const items = example();
    items.c1 = { ...items.c1, status: 'cancelled' };
    items.c2 = { ...items.c2, status: 'cancelled' };
    expect(range(resizeSubtree(items, 'p', '2026-06-22', '2026-06-29'), 'p')).toBe('06-22..06-29');
  });

  it('nhiều cấp: cha đúng ngày vừa đặt, không mục nào vượt ra ngoài', () => {
    const seed = createSeed();
    const epic = 's1-p1-e1';
    for (const [start, end] of [
      ['2026-10-01', '2026-10-07'],
      ['2026-09-15', '2027-03-31'],
      ['2026-11-11', '2026-11-11'],
    ]) {
      const tree = buildTree(resizeSubtree(seed, epic, start, end));
      expect([tree.byId[epic].start, tree.byId[epic].end]).toEqual([start, end]);
      for (const id of subtreeIds(tree, epic)) {
        const node = tree.byId[id];
        if (node.status === 'cancelled') continue;
        const parent = tree.byId[node.parentId!];
        expect(duration(node.start!, node.end!)).toBeGreaterThanOrEqual(1);
        if (id !== epic) {
          expect(node.start! >= parent.start!).toBe(true);
          expect(node.end! <= parent.end!).toBe(true);
        }
      }
    }
  });

  it('nhánh giữa toàn Cancelled không bị đụng tới', () => {
    const items = build([
      item('e', 'epic', null, '2026-01-01', '2026-01-01'),
      item('t1', 'task', 'e', '2026-01-01', '2026-01-01'),
      item('a', 'subtask', 't1', '2026-06-01', '2026-06-10'),
      item('t2', 'task', 'e', '2026-01-01', '2026-01-01'),
      item('b', 'subtask', 't2', '2026-02-01', '2026-02-05', 'cancelled'),
    ]);
    const next = resizeSubtree(items, 'e', '2026-06-01', '2026-06-05');
    expect(next.b).toBe(items.b);
    expect(range(next, 'a')).toBe('06-01..06-05');
  });

  it('ngày sai hoặc mục không có con thì không đổi', () => {
    const items = example();
    expect(resizeSubtree(items, 'p', '2026-06-25', '2026-06-24')).toBe(items);
    expect(resizeSubtree(items, 'c1', '2026-06-01', '2026-06-02')).toBe(items);
    // Đặt đúng ngày đang có.
    expect(resizeSubtree(items, 'p', '2026-06-20', '2026-06-29')).toBe(items);
  });
});

describe('đổi ngày theo ô nhập', () => {
  it('setRange: mục lá đặt thẳng, mục cha co giãn', () => {
    const items = example();
    expect(range(setRange(items, 'c1', '2026-06-01', '2026-06-02'), 'c1')).toBe('06-01..06-02');
    expect(range(setRange(items, 'p', '2026-06-22', '2026-06-29'), 'c1')).toBe('06-22..06-24');
  });

  it('bắt đầu mới trong khoảng: giữ ngày kết thúc', () => {
    expect(range(changeStart(example(), 'p', '2026-06-22'), 'p')).toBe('06-22..06-29');
  });

  it('bắt đầu mới muộn hơn kết thúc: cha dời cả nhánh, giữ số ngày', () => {
    const next = changeStart(example(), 'p', '2026-07-10');
    expect(range(next, 'p')).toBe('07-10..07-19');
    expect(range(next, 'c2')).toBe('07-14..07-19');
  });

  it('bắt đầu mới muộn hơn kết thúc: mục lá còn một ngày', () => {
    expect(range(changeStart(example(), 'c1', '2026-07-10'), 'c1')).toBe('07-10..07-10');
  });

  it('đổi số ngày giữ ngày bắt đầu', () => {
    expect(range(changeDuration(example(), 'p', 8), 'p')).toBe('06-20..06-27');
    expect(range(changeDuration(example(), 'c1', 2), 'c1')).toBe('06-20..06-21');
  });

  it.each([0, -1, 1.5, 3651, Number.NaN])('số ngày %s bị bỏ qua', (days) => {
    const items = example();
    expect(changeDuration(items, 'p', days)).toBe(items);
  });

  it('restoreDates trả lại ngày cũ', () => {
    const items = example();
    const next = resizeSubtree(items, 'p', '2026-06-22', '2026-06-29');
    const previous = { c1: items.c1, c2: items.c2 };
    expect(restoreDates(next, previous)).toEqual(items);
  });
});
