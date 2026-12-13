import { describe, expect, it } from 'vitest';
import { blockedBy, changeProblem, linkProblem, savedProblem, schedule, successorOf } from './dependency';
import { buildTree, shiftSubtree } from './tree';
import type { Item, Items, ItemType } from './types';

const item = (id: string, type: ItemType, parentId: string | null, extra: Partial<Item> = {}): Item => ({
  id,
  type,
  parentId,
  name: id.toUpperCase(),
  description: '',
  status: 'todo',
  ...extra,
});
const days = (start: string, end: string) => ({ start: `2026-01-${start}`, end: `2026-01-${end}` });
const make = (...list: Item[]): Items => Object.fromEntries(list.map((entry) => [entry.id, entry]));

/** Hai Epic x, y; x có task a, b; y có task c (hai subtask c1, c2). */
const base = (patch: Record<string, Partial<Item>> = {}): Items => {
  const items = make(
    item('s', 'space', null),
    item('p', 'project', 's'),
    item('x', 'epic', 'p'),
    item('y', 'epic', 'p'),
    item('a', 'task', 'x', days('01', '05')),
    item('b', 'task', 'x', days('10', '12')),
    item('c', 'task', 'y'),
    item('c1', 'subtask', 'c', days('08', '09')),
    item('c2', 'subtask', 'c', days('10', '10')),
  );
  for (const [id, fields] of Object.entries(patch)) items[id] = { ...items[id], ...fields };
  return items;
};
const range = (items: Items, id: string) => {
  const { start, end } = buildTree(items).byId[id];
  return [start, end];
};

describe('dependency: nối được gì', () => {
  it('hai mục cùng cấp, kể cả khác cha', () => {
    expect(linkProblem(base(), 'a', 'b')).toBeNull();
    expect(linkProblem(base(), 'a', 'c')).toBeNull();
    expect(linkProblem(base(), 'x', 'y')).toBeNull();
  });

  it('không nối khác cấp, Space, chính nó', () => {
    expect(linkProblem(base(), 'a', 'x')).toMatch(/cùng cấp/);
    expect(linkProblem(base(), 's', 's')).not.toBeNull();
    expect(linkProblem(base(), 'a', 'a')).not.toBeNull();
  });

  it('mỗi mục một trước, một sau', () => {
    const items = base({ b: { predecessorId: 'a', ...days('05', '07') } });
    expect(successorOf(items, 'a')).toBe('b');
    expect(linkProblem(items, 'a', 'c')).toMatch(/đã có mục sau/);
    expect(linkProblem(items, 'c', 'b')).toMatch(/đã có mục trước/);
    expect(linkProblem(items, 'b', 'c')).toBeNull();
  });

  it('không thành vòng, kể cả vòng đi qua cấp cha', () => {
    expect(linkProblem(base({ b: { predecessorId: 'a' } }), 'b', 'a')).toMatch(/vòng/);
    expect(linkProblem(base({ y: { predecessorId: 'x' } }), 'c', 'a')).toMatch(/vòng/);
  });

  it('mục trước phải có ngày kết thúc', () => {
    expect(linkProblem(base({ a: { start: undefined, end: undefined } }), 'a', 'b')).toMatch(/ngày kết thúc/);
  });

  it('mục sau đang làm dở mà mục trước chưa xong thì không nối được', () => {
    expect(linkProblem(base({ c2: { status: 'in_progress' } }), 'a', 'c')).toMatch(/đang làm/);
    expect(linkProblem(base({ c2: { status: 'in_progress' }, a: { status: 'done' } }), 'a', 'c')).toBeNull();
  });
});

describe('dependency: dời lịch', () => {
  it('mục sau bắt đầu đúng ngày mục trước kết thúc, giữ số ngày, kể cả cấp con', () => {
    const next = schedule(base({ c: { predecessorId: 'a' } }));
    expect(range(next, 'c')).toEqual(['2026-01-05', '2026-01-07']);
    expect(range(next, 'c2')).toEqual(['2026-01-07', '2026-01-07']);
  });

  it('lan theo chuỗi', () => {
    const next = schedule(base({ b: { predecessorId: 'a' }, c: { predecessorId: 'b' } }));
    expect(range(next, 'b')).toEqual(['2026-01-05', '2026-01-07']);
    expect(range(next, 'c')).toEqual(['2026-01-07', '2026-01-09']);
  });

  it('mục sau chưa có ngày thì nhận một ngày; không có gì đổi thì giữ nguyên đối tượng', () => {
    const next = schedule(base({ b: { predecessorId: 'a', start: undefined, end: undefined } }));
    expect(range(next, 'b')).toEqual(['2026-01-05', '2026-01-05']);
    expect(schedule(next)).toBe(next);
  });
});

describe('dependency: chặn', () => {
  const linked = () => schedule(base({ c: { predecessorId: 'a' } }));

  it('mục sau và cấp con của nó bị chặn tới khi mục trước Done hoặc Cancelled', () => {
    expect(blockedBy(linked(), 'c1')?.id).toBe('a');
    expect(blockedBy(linked(), 'b')).toBeUndefined();
    const done = { ...linked(), a: { ...linked().a, status: 'done' as const } };
    expect(blockedBy(done, 'c1')).toBeUndefined();
  });

  it('không chuyển được sang In Progress, Done; To Do, Hold thì được', () => {
    const before = linked();
    const set = (status: Item['status']) => ({ ...before, c1: { ...before.c1, status } });
    expect(changeProblem(before, set('in_progress'))).toMatch(/A/);
    expect(changeProblem(before, set('done'))).not.toBeNull();
    expect(changeProblem(before, set('pending'))).toBeNull();
  });

  it('không tự đổi được ngày bắt đầu của mục sau; đổi ngày kết thúc thì được', () => {
    const before = linked();
    expect(changeProblem(before, shiftSubtree(before, 'c', 2))).toMatch(/Ngày bắt đầu do/);
    expect(changeProblem(before, { ...before, c2: { ...before.c2, ...days('07', '20') } })).toBeNull();
  });

  it('đổi ngày kết thúc của mục trước, hoặc dời cả cha chứa hai mục, thì được', () => {
    const before = schedule(base({ b: { predecessorId: 'a' } }));
    expect(changeProblem(before, { ...before, a: { ...before.a, end: '2026-01-08' } })).toBeNull();
    expect(changeProblem(before, shiftSubtree(before, 'x', 3))).toBeNull();
  });

  it('API: dữ liệu sau khi ghi phải khớp lịch', () => {
    const before = linked();
    const onlyPredecessor = { ...before, a: { ...before.a, end: '2026-01-08' } };
    expect(savedProblem(before, onlyPredecessor)).toMatch(/Ngày bắt đầu/);
    expect(savedProblem(before, schedule(onlyPredecessor))).toBeNull();
    // Dữ liệu lệch từ trước không chặn thay đổi không liên quan.
    const stale = base({ b: { predecessorId: 'a' } });
    expect(savedProblem(stale, { ...stale, c1: { ...stale.c1, name: 'khác' } })).toBeNull();
  });

  it('API: kết nối mới cũng phải hợp lệ', () => {
    const before = base();
    expect(savedProblem(before, { ...before, x: { ...before.x, predecessorId: 'a' } })).toMatch(/cùng cấp/);
    expect(savedProblem(before, schedule({ ...before, b: { ...before.b, predecessorId: 'a' } }))).toBeNull();
  });
});

describe('dependency: sau review', () => {
  /** x → y khớp lịch: y bắt đầu ngày x kết thúc. */
  const epics = () => schedule(base({ y: { predecessorId: 'x' } }));
  const move = (items: Items, id: string, parentId: string): Items => ({ ...items, [id]: { ...items[id], parentId } });

  it('không nối khi mâu thuẫn với kết nối ở cấp cha', () => {
    expect(linkProblem(epics(), 'a', 'c')).toMatch(/mâu thuẫn/i);
  });

  it('không chuyển cha nếu làm các kết nối thành vòng', () => {
    const items = schedule(base({ y: { predecessorId: 'x' }, b: { predecessorId: 'a' } }));
    items.m = item('m', 'task', 'x');
    const linked = { ...items, b: { ...items.b, predecessorId: 'm' } };
    const moved = move(linked, 'm', 'y');
    expect(changeProblem(linked, moved)).toMatch(/vòng/);
    expect(savedProblem(linked, moved)).toMatch(/vòng/);
  });

  it('không chuyển mục đang làm vào dưới mục bị giữ', () => {
    const items = epics();
    items.n = item('n', 'task', 'x', { status: 'in_progress', ...days('12', '12') });
    expect(savedProblem(items, move(items, 'n', 'y'))).toMatch(/hoàn thành/);
  });
});
