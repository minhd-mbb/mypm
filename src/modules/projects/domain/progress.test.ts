import { describe, expect, it } from 'vitest';
import { leafProgress, setLeafProgress, withProgress, withStatus } from './progress';
import { removeSubtree } from './remove';
import { createSeed } from './seed';
import { restoreStatuses, setSubtreeStatus } from './status';
import { buildTree, moveItem, progressPercent } from './tree';
import type { Item, Items, ItemType, Status } from './types';
import { isItem } from './validate';

const item = (id: string, type: ItemType, parentId: string | null, patch: Partial<Item> = {}): Item => ({
  id,
  type,
  parentId,
  name: id,
  description: '',
  start: '2026-09-01',
  end: '2026-09-01',
  status: 'todo',
  ...patch,
});

const of = (...list: Item[]): Items => Object.fromEntries(list.map((i) => [i.id, i]));

/** Space s → Project pr → Epic p → các Task c1, c2… mỗi mục một ngày. */
const make = (...children: Partial<Item>[]): Items =>
  of(
    item('s', 'space', null),
    item('pr', 'project', 's'),
    item('p', 'epic', 'pr'),
    ...children.map((patch, i) => item(`c${i + 1}`, 'task', 'p', patch)),
  );

const percent = (items: Items, id: string) => progressPercent(buildTree(items).byId[id]);
const shown = (i: Item) => [i.status, leafProgress(i)];

describe('chọn trạng thái ở mục cuối nhánh', () => {
  it.each<[Status, number | undefined, Status, number]>([
    ['in_progress', 30, 'done', 100],
    ['in_progress', 30, 'todo', 0],
    ['done', undefined, 'in_progress', 99],
    ['done', undefined, 'pending', 99],
    ['in_progress', 30, 'pending', 30],
    ['pending', 30, 'in_progress', 30],
    ['todo', undefined, 'in_progress', 0],
    ['in_progress', 30, 'cancelled', 30],
    ['done', undefined, 'cancelled', 100],
    ['cancelled', 100, 'in_progress', 99],
  ])('%s %s%% chọn %s thì %i%%', (status, progress, next, expected) => {
    expect(shown(withStatus(item('a', 'task', 'p', { status, progress }), next))).toEqual([next, expected]);
  });
});

describe('nhập % ở mục cuối nhánh', () => {
  it.each<[Status, number, Status]>([
    ['todo', 100, 'done'],
    ['pending', 100, 'done'],
    ['todo', 40, 'in_progress'],
    ['done', 40, 'in_progress'],
    ['in_progress', 40, 'in_progress'],
    ['pending', 40, 'pending'],
    ['done', 0, 'todo'],
    ['in_progress', 0, 'in_progress'],
    ['pending', 0, 'pending'],
    ['todo', 0, 'todo'],
  ])('%s nhập %i thì %s', (status, value, expected) => {
    expect(shown(withProgress(item('a', 'task', 'p', { status }), value))).toEqual([expected, value]);
  });

  it('0% thì không giữ trường progress', () => {
    const next = withProgress(item('a', 'task', 'p', { status: 'in_progress', progress: 40 }), 0);
    expect('progress' in next).toBe(false);
  });

  it.each([101, -1, 12.5, Number.NaN])('bỏ giá trị %s', (value) => {
    const items = make({});
    expect(setLeafProgress(items, 'c1', value)).toBe(items);
  });

  it('không đặt được cho mục cha, mục Cancelled, mục không tồn tại, hoặc khi không đổi gì', () => {
    const items = make({ status: 'cancelled' }, { status: 'in_progress', progress: 20 });
    for (const [id, value] of [['p', 50], ['c1', 50], ['khong-co', 50], ['c2', 20]] as const) {
      expect(setLeafProgress(items, id, value)).toBe(items);
    }
    expect(setLeafProgress(items, 'c2', 60).c2.progress).toBe(60);
  });
});

describe('số hiển thị suy theo trạng thái', () => {
  it.each<[Status, number | undefined, number]>([
    ['done', undefined, 100],
    ['todo', 40, 0],
    ['in_progress', 100, 99],
    ['pending', 100, 99],
    ['in_progress', undefined, 0],
    ['cancelled', 70, 70],
  ])('%s lưu %s thì hiện %i', (status, progress, expected) => {
    expect(leafProgress({ status, progress })).toBe(expected);
  });
});

describe('% của mục cha', () => {
  it('trung bình theo số ngày của các mục cuối nhánh', () => {
    const items = make({}, { end: '2026-09-08' });
    items.u1 = item('u1', 'subtask', 'c1', { status: 'done' });
    items.u2 = item('u2', 'subtask', 'c1', { status: 'done' });
    // Hai subtask 1 ngày xong, c2 dài 8 ngày chưa làm: 200 / 10.
    expect([percent(items, 'c1'), percent(items, 'p'), percent(items, 's')]).toEqual([100, 20, 20]);
  });

  it('còn mục chưa xong thì tối đa 99', () => {
    const items = make({ status: 'done', end: '2029-05-26' }, { status: 'in_progress' });
    expect(percent(items, 'p')).toBe(99);
  });

  it('đã có việc được làm thì tối thiểu 1', () => {
    const items = make({ status: 'in_progress', progress: 1 }, { end: '2029-05-26' });
    expect(percent(items, 'p')).toBe(1);
  });

  it('bỏ mục và nhánh Cancelled', () => {
    const items = make({ status: 'in_progress', progress: 40 }, { status: 'cancelled', progress: 90 }, {});
    items.u = item('u', 'subtask', 'c3', { status: 'cancelled', progress: 80 });
    expect(percent(items, 'p')).toBe(40);
    expect(percent(items, 'c3')).toBeNull();
  });

  it('không còn gì để tính thì cha là null, mục lá vẫn có số đã lưu', () => {
    const items = make({ status: 'cancelled', progress: 70 });
    expect([percent(items, 'p'), percent(items, 'c1')]).toEqual([null, 70]);
  });
});

describe('thao tác cả nhánh và cấu trúc', () => {
  const base = () => make({ status: 'done' }, { status: 'in_progress', progress: 40 }, { status: 'pending', progress: 10 });

  it('To Do cả nhánh đưa mọi mục về 0', () => {
    const next = setSubtreeStatus(base(), 'p', 'todo').items;
    expect(['c1', 'c2', 'c3'].map((id) => next[id].progress ?? 0)).toEqual([0, 0, 0]);
  });

  it('Cancelled cả nhánh giữ số đang hiển thị', () => {
    const next = setSubtreeStatus(base(), 'p', 'cancelled').items;
    expect(['c1', 'c2', 'c3'].map((id) => percent(next, id))).toEqual([100, 40, 10]);
  });

  it.each(['todo', 'cancelled'] as const)('hoàn tác %s trả đúng trạng thái và %%', (status) => {
    const items = base();
    const result = setSubtreeStatus(items, 'p', status);
    expect(restoreStatuses(result.items, result.previous)).toEqual(items);
  });

  it('xóa con cuối cùng thì cha giữ % đã tính', () => {
    const next = removeSubtree(make({ status: 'in_progress', progress: 40 }), 'c1');
    expect(percent(next, 'p')).toBe(40);
  });

  it('đổi trạng thái cả nhánh không ghi % cho mục cha', () => {
    const items = make({}, {});
    items.p = { ...items.p, status: 'done' };
    expect(setSubtreeStatus(items, 'p', 'cancelled').items.p.progress).toBeUndefined();
  });

  it.each(['xóa', 'chuyển'])('%s con cuối của nhánh toàn Cancelled thì cha không hiện số cũ', (action) => {
    const items = make({ status: 'cancelled', progress: 60 });
    // Số còn lại từ lúc mục này chưa có con.
    items.p = { ...items.p, progress: 40 };
    items.p2 = item('p2', 'epic', 'pr');
    const next = action === 'xóa' ? removeSubtree(items, 'c1') : moveItem(items, 'c1', 'p2');
    expect([next.p.status, percent(next, 'p')]).toEqual(['cancelled', 0]);
  });

  it('chuyển con cuối cùng đi thì cha cũ giữ % đã tính', () => {
    const items = make({ status: 'in_progress', progress: 40 });
    items.p2 = item('p2', 'epic', 'pr');
    expect(percent(moveItem(items, 'c1', 'p2'), 'p')).toBe(40);
  });
});

describe('kiểm dữ liệu và dữ liệu mẫu', () => {
  it.each([101, -1, 1.5, '5'])('từ chối progress %s', (progress) => {
    expect(isItem({ ...item('a', 'task', 'p'), progress })).toBe(false);
  });

  it.each([undefined, 0, 100])('nhận progress %s', (progress) => {
    expect(isItem({ ...item('a', 'task', 'p'), progress })).toBe(true);
  });

  it('dữ liệu mẫu có mục In Progress đã làm dở', () => {
    const partial = Object.values(createSeed()).filter((i) => i.progress);
    expect(partial.length).toBeGreaterThan(0);
    expect(partial.every((i) => i.status === 'in_progress' && i.progress! > 0 && i.progress! < 100)).toBe(true);
  });
});
