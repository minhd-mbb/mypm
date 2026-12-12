import { describe, expect, it } from 'vitest';
import { applyToItems } from '../sync/apply';
import { diffItems } from '../sync/diff';
import { quickChild } from './quick';
import { buildTree, changeDuration, changeStart, moveItem, progressPercent, setLeafDates, setRange, shiftSubtree, timeSpan } from './tree';
import type { Item, Items } from './types';
import { isItem } from './validate';

const item = (id: string, type: Item['type'], parentId: string | null, extra: Partial<Item> = {}): Item => ({
  id,
  type,
  parentId,
  name: id,
  description: '',
  status: 'todo',
  ...extra,
});
const family = (...children: Partial<Item>[]): Items =>
  Object.fromEntries(
    [item('e', 'epic', null), item('t', 'task', 'e'), ...children.map((extra, i) => item(`u${i + 1}`, 'subtask', 't', extra))].map((i) => [i.id, i]),
  );
const dates = (items: Items, id = 't') => {
  const { start, end } = buildTree(items).byId[id];
  return [start, end];
};

describe('mục không bắt buộc có ngày', () => {
  it('hợp lệ khi thiếu một hoặc cả hai ngày; ngược ngày vẫn bị từ chối', () => {
    expect(isItem(item('a', 'task', 'e'))).toBe(true);
    expect(isItem(item('a', 'task', 'e', { start: '2026-01-02' }))).toBe(true);
    expect(isItem(item('a', 'task', 'e', { end: '2026-01-02' }))).toBe(true);
    expect(isItem(item('a', 'task', 'e', { start: '2026-01-02', end: '2026-01-01' }))).toBe(false);
    expect(isItem(item('a', 'task', 'e', { start: '' }))).toBe(false);
  });

  it('mục cha: bắt đầu sớm nhất, kết thúc muộn nhất trong các ngày đang có', () => {
    expect(dates(family({ start: '2026-03-05' }, { end: '2026-03-20' }, {}))).toEqual(['2026-03-05', '2026-03-20']);
    expect(dates(family({ start: '2026-03-05' }, { start: '2026-03-09' }))).toEqual(['2026-03-05', undefined]);
    expect(dates(family({}, {}))).toEqual([undefined, undefined]);
    // Ngày ngược nhau: lấy sớm nhất và muộn nhất trong mọi ngày.
    expect(dates(family({ end: '2026-03-01' }, { start: '2026-03-10' }))).toEqual(['2026-03-01', '2026-03-10']);
  });

  it('% mục cha tính mục thiếu ngày như 1 ngày', () => {
    const items = family({ status: 'done' }, { start: '2026-03-01' }, { start: '2026-03-01', end: '2026-03-02' });
    expect(progressPercent(buildTree(items).byId.t)).toBe(25);
  });

  it('timeSpan lấy mọi ngày đang có; không có ngày nào thì null', () => {
    expect(timeSpan(buildTree(family({ end: '2026-03-02' }, { start: '2026-03-09' })), ['t'])).toEqual({
      first: '2026-03-02',
      last: '2026-03-09',
    });
    expect(timeSpan(buildTree(family({}, {})), ['t'])).toBeNull();
  });

  it('đặt, xóa từng ngày của mục lá', () => {
    const items = family({});
    const started = setRange(items, 'u1', '2026-03-05', undefined);
    expect(started.u1).toMatchObject({ start: '2026-03-05' });
    expect(started.u1).not.toHaveProperty('end');
    const both = setLeafDates(started, 'u1', '2026-03-05', '2026-03-07');
    expect(both.u1.end).toBe('2026-03-07');
    expect(setLeafDates(both, 'u1', undefined, undefined).u1).not.toHaveProperty('start');
    expect(setLeafDates(items, 'u1', '2026-03-05', '2026-03-04')).toBe(items);
    expect(setLeafDates(items, 'u1', undefined, undefined)).toBe(items);
    expect(changeStart(items, 'u1', '2026-03-05').u1.start).toBe('2026-03-05');
    expect(changeStart(both, 'u1', '').u1).not.toHaveProperty('start');
    expect(changeDuration(items, 'u1', 3)).toBe(items);
    expect(changeDuration(started, 'u1', 3).u1.end).toBe('2026-03-07');
  });

  it('dời, co giãn nhánh bỏ qua ngày đang thiếu', () => {
    const items = family({ start: '2026-03-01', end: '2026-03-10' }, { end: '2026-03-10' }, {});
    const moved = shiftSubtree(items, 't', 2);
    expect(moved.u2).toMatchObject({ end: '2026-03-12' });
    expect(moved.u2).not.toHaveProperty('start');
    expect(moved.u3).not.toHaveProperty('end');
    const resized = setRange(items, 't', '2026-03-01', '2026-03-05');
    expect(dates(resized)).toEqual(['2026-03-01', '2026-03-05']);
    expect(resized.u2.end).toBe('2026-03-05');
    expect(resized.u3).toBe(items.u3);
  });

  it('cha mất con cuối giữ ngày đã cộng dồn, kể cả khi trống; ghi null khi xóa ngày', () => {
    const items: Items = {
      ...family({}),
      t: item('t', 'task', 'e', { start: '2026-01-01', end: '2026-01-02' }),
      t2: item('t2', 'task', 'e'),
    };
    const next = moveItem(items, 'u1', 't2');
    expect(next.t).not.toHaveProperty('start');
    const changes = diffItems(items, next);
    expect(changes).toContainEqual({ op: 'patch', id: 't', fields: { start: null, end: null } });
    const applied = applyToItems(items, [{ op: 'patch', id: 't', fields: { start: null, end: '2026-02-01' } }]);
    expect(applied.t).not.toHaveProperty('start');
    expect(applied.t.end).toBe('2026-02-01');
  });

  it('mục thêm nhanh để trống ngày', () => {
    const child = quickChild(item('t', 'task', 'e', { start: '2026-01-01', end: '2026-01-02' }), 'n')!;
    expect(child).not.toHaveProperty('start');
    expect(child).not.toHaveProperty('end');
  });
});
