import { describe, expect, it } from 'vitest';
import { restoreStatuses, setSubtreeStatus, setUrgent } from './status';
import { buildTree, moveItem, progressPercent, timeSpan } from './tree';
import type { Item, Items, ItemType } from './types';

const item = (id: string, type: ItemType, parentId: string | null, patch: Partial<Item> = {}): Item => ({
  id,
  type,
  parentId,
  name: id,
  description: '',
  start: '2026-09-01',
  end: '2026-09-02',
  status: 'todo',
  ...patch,
});

/** Space s → Project pr → Epic p → các Task c1, c2… */
const make = (children: Partial<Item>[]): Items =>
  Object.fromEntries(
    [
      item('s', 'space', null),
      item('pr', 'project', 's'),
      item('p', 'epic', 'pr'),
      ...children.map((patch, i) => item(`c${i + 1}`, 'task', 'p', patch)),
    ].map((i) => [i.id, i]),
  );

describe('trạng thái mục cha', () => {
  it.each([
    [['cancelled', 'cancelled'], 'cancelled'],
    [['done', 'done', 'cancelled'], 'done'],
    [['todo', 'todo'], 'todo'],
    [['pending', 'pending'], 'pending'],
    [['in_progress', 'in_progress'], 'in_progress'],
    [['todo', 'done'], 'in_progress'],
    [['todo', 'pending'], 'in_progress'],
    [['done', 'pending'], 'in_progress'],
  ] as const)('con %j thì cha %s', (children, expected) => {
    expect(buildTree(make(children.map((status) => ({ status })))).byId.p.status).toBe(expected);
  });

  it('tính lần lượt qua nhiều cấp', () => {
    const items = make([{}]);
    items.u = item('u', 'subtask', 'c1', { status: 'done' });
    const { byId } = buildTree(items);
    expect(['c1', 'p', 'pr', 's'].map((id) => byId[id].status)).toEqual(['done', 'done', 'done', 'done']);
  });
});

describe('ngày và tiến độ', () => {
  const early = { start: '2026-08-01', end: '2026-12-31' };

  it('ngày bỏ qua con Cancelled', () => {
    const { byId } = buildTree(make([{}, { status: 'cancelled', ...early }]));
    expect([byId.p.start, byId.p.end]).toEqual(['2026-09-01', '2026-09-02']);
  });

  it('mọi con Cancelled thì lấy ngày từ tất cả con', () => {
    const { byId } = buildTree(make([{ status: 'cancelled' }, { status: 'cancelled', ...early }]));
    expect([byId.p.start, byId.p.end]).toEqual(['2026-08-01', '2026-12-31']);
  });

  it('tiến độ bỏ mục Cancelled', () => {
    const { byId } = buildTree(make([{ status: 'done' }, {}, { status: 'cancelled' }]));
    expect(progressPercent(byId.p)).toBe(50);
  });

  it('không còn gì để tính thì tiến độ null', () => {
    const { byId } = buildTree(make([{ status: 'cancelled' }]));
    expect(progressPercent(byId.p)).toBeNull();
    expect(progressPercent(byId.c1)).toBeNull();
  });

  it('timeSpan gồm cả mục Cancelled nằm ngoài ngày của cha', () => {
    const tree = buildTree(make([{}, { status: 'cancelled', ...early }]));
    expect(timeSpan(tree, ['p'])).toEqual({ first: '2026-08-01', last: '2026-12-31' });
    expect(timeSpan(tree, [])).toBeNull();
  });
});

describe('Urgent khi hiển thị', () => {
  it.each(['done', 'cancelled'] as const)('ẩn khi %s, hiện lại khi mở lại', (status) => {
    expect(buildTree(make([{ urgent: true, status }])).byId.c1.urgentShown).toBe(false);
    expect(buildTree(make([{ urgent: true, status: 'todo' }])).byId.c1.urgentShown).toBe(true);
  });

  it('đếm mọi cấp bên dưới, bỏ mục ẩn, không bật cờ của cha', () => {
    const items = make([{ urgent: true }, { urgent: true, status: 'done' }, {}]);
    items.u = item('u', 'subtask', 'c3', { urgent: true });
    const { byId } = buildTree(items);
    expect([byId.p.urgentCount, byId.s.urgentCount, byId.c3.urgentCount]).toEqual([2, 2, 1]);
    expect([byId.p.urgentShown, byId.c3.urgentShown]).toEqual([false, false]);
  });
});

describe('chuyển cha', () => {
  it('chuyển hết con đi thì giữ trạng thái đã tính', () => {
    const items = make([{ status: 'pending' }]);
    items.p2 = item('p2', 'epic', 'pr');
    const next = buildTree(moveItem(items, 'c1', 'p2'));
    expect(next.byId.p.childIds).toEqual([]);
    expect(next.byId.p.status).toBe('pending');
  });
});

describe('thao tác cả nhánh', () => {
  const base = () => {
    const items = make([{ status: 'done' }, { status: 'done', urgent: true }, { status: 'cancelled' }, {}]);
    items.p2 = item('p2', 'epic', 'pr', { status: 'pending', urgent: true });
    return items;
  };

  it('chuyển cả nhánh, nhánh khác giữ nguyên', () => {
    const items = base();
    const next = setSubtreeStatus(items, 'p', 'cancelled').items;
    expect(['p', 'c1', 'c2', 'c3', 'c4'].map((id) => next[id].status)).toEqual(Array(5).fill('cancelled'));
    expect(next.p2).toBe(items.p2);
    expect(next.pr).toBe(items.pr);
    expect(buildTree(next).byId.p.status).toBe('cancelled');
  });

  it('đếm theo trạng thái tính, không theo trạng thái lưu', () => {
    // p lưu todo nhưng đang tính là done.
    const result = setSubtreeStatus(make([{ status: 'done' }, { status: 'done' }]), 'p', 'todo');
    expect([result.changed, result.changedDone]).toEqual([3, 3]);
  });

  it('mục đã đúng trạng thái thì không đếm', () => {
    const result = setSubtreeStatus(base(), 'p', 'cancelled');
    // p, c1, c2, c4 đổi; c3 đã Cancelled.
    expect([result.changed, result.changedDone]).toEqual([4, 2]);
  });

  it('restoreStatuses trả đúng giá trị cũ', () => {
    const items = base();
    const result = setSubtreeStatus(items, 'p', 'cancelled');
    expect(restoreStatuses(result.items, result.previous)).toEqual(items);
  });

  it('đổi trạng thái nhánh giữ nguyên cờ Urgent', () => {
    expect(setSubtreeStatus(base(), 'p', 'cancelled').items.c2.urgent).toBe(true);
  });

  it('bật Urgent bỏ qua mục Done và Cancelled', () => {
    const items = make([{ status: 'done' }, { status: 'cancelled' }, {}, { status: 'pending' }]);
    const next = setUrgent(items, 'p', true);
    expect(['p', 'c1', 'c2', 'c3', 'c4'].map((id) => !!next[id].urgent)).toEqual([true, false, false, true, true]);
  });

  it('bật Urgent trên mục đang Done thì không đổi gì', () => {
    const items = make([{ status: 'done' }]);
    expect(setUrgent(items, 'p', true)).toBe(items);
  });

  it('tắt Urgent xóa mọi cờ trong nhánh, kể cả cờ đang ẩn', () => {
    const next = setUrgent(base(), 'p', false);
    expect('urgent' in next.c2).toBe(false);
    expect(next.p2.urgent).toBe(true);
  });

  it('id không tồn tại thì trả về dữ liệu cũ', () => {
    const items = base();
    expect(setUrgent(items, 'khong-co', true)).toBe(items);
    expect(setSubtreeStatus(items, 'khong-co', 'todo')).toEqual({ items, previous: {}, changed: 0, changedDone: 0 });
  });
});
