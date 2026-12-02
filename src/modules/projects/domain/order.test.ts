import { describe, expect, it } from 'vitest';
import { columnDrop, dropSlot, orderTree, placeAmong, ROOT_KEY, sameList, snapshotOrder, stepAmong } from './order';
import { createSeed } from './seed';
import { buildTree } from './tree';
import type { Items } from './types';

const T1 = 's1-p1-e1-t1';
// Bốn Subtask của T1 bắt đầu 04/10, 03/10, 10/10, 03/10 theo thứ tự tạo.
const [U1, U2, U3, U4] = [1, 2, 3, 4].map((n) => `${T1}-u${n}`);
const tree = () => buildTree(createSeed());

describe('orderTree: mặc định theo ngày bắt đầu', () => {
  it('mọi cấp xếp theo ngày bắt đầu tăng dần, kể cả cấp Space', () => {
    const ordered = orderTree(tree(), {});
    const sorted = (ids: string[]) => ids.every((id, i) => i === 0 || ordered.byId[ids[i - 1]].start <= ordered.byId[id].start);
    expect(sorted(ordered.rootIds)).toBe(true);
    expect(Object.values(ordered.byId).every((node) => sorted(node.childIds))).toBe(true);
    expect(ordered.byId[T1].childIds).toEqual([U2, U4, U1, U3]);
  });

  it('hòa ngày thì giữ thứ tự gốc, ổn định giữa các lần dựng', () => {
    const first = orderTree(tree(), {}).byId[T1].childIds;
    expect(first.indexOf(U2)).toBeLessThan(first.indexOf(U4));
    expect(orderTree(tree(), {}).byId[T1].childIds).toEqual(first);
  });

  it('mục cha theo ngày bắt đầu đã tính từ cấp con; giữ nguyên số liệu đã cộng dồn', () => {
    const base = tree();
    const ordered = orderTree(base, {});
    expect(ordered.byId[T1]).toMatchObject({ start: base.byId[T1].start, end: base.byId[T1].end, doneWork: base.byId[T1].doneWork });
  });

  it('không đổi cây gốc', () => {
    const base = tree();
    const before = [...base.byId[T1].childIds];
    orderTree(base, { [T1]: [U3] });
    expect(base.byId[T1].childIds).toEqual(before);
  });
});

describe('orderTree: thứ tự đã lưu', () => {
  it('cha có danh sách thì theo danh sách, mục chưa có xếp theo ngày vào cuối', () => {
    expect(orderTree(tree(), { [T1]: [U3, U1] }).byId[T1].childIds).toEqual([U3, U1, U2, U4]);
  });

  it('bỏ mã lạ, mã trùng và mã của cha khác', () => {
    const order = { [T1]: [U3, 'khong-co', U3, 's1-p1-e1-t2-u1', U1] };
    expect(orderTree(tree(), order).byId[T1].childIds).toEqual([U3, U1, U2, U4]);
  });

  it('cha khác không bị ảnh hưởng', () => {
    const base = orderTree(tree(), {});
    const changed = orderTree(tree(), { [T1]: [U3] });
    expect(changed.byId['s1-p1-e1-t2'].childIds).toEqual(base.byId['s1-p1-e1-t2'].childIds);
  });

  it('khóa rỗng là thứ tự của Space', () => {
    expect(orderTree(tree(), { [ROOT_KEY]: ['s2', 's1'] }).rootIds).toEqual(['s2', 's1']);
  });

  it('mã trùng tên thuộc tính của Object không lẫn vào', () => {
    expect(() => orderTree(tree(), {})).not.toThrow();
    const seed = createSeed();
    const items = { ...seed, ['constructor']: { ...seed.s1, id: 'constructor', uid: 9999, code: 'CTOR' } };
    expect(orderTree(buildTree(items as unknown as Items), {}).rootIds).toContain('constructor');
  });
});

describe('snapshotOrder', () => {
  it('ghi lại thứ tự đầy đủ của mọi cha, kể cả Space; dựng lại đúng cây', () => {
    const ordered = orderTree(tree(), { [T1]: [U3] });
    const snapshot = snapshotOrder(ordered);
    expect(snapshot[ROOT_KEY]).toEqual(ordered.rootIds);
    expect(snapshot[T1]).toEqual(ordered.byId[T1].childIds);
    expect(orderTree(tree(), snapshot)).toEqual(ordered);
  });
});

describe('placeAmong', () => {
  const full = ['a', 'b', 'c', 'd'];
  const hidden = ['a', 'x', 'b', 'y', 'c'];
  const visible = ['a', 'b', 'c'];

  it('đặt trước một mục', () => {
    expect(placeAmong(full, full, 'd', 'b')).toEqual(['a', 'd', 'b', 'c']);
    expect(placeAmong(hidden, visible, 'a', 'c')).toEqual(['x', 'b', 'y', 'a', 'c']);
    expect(placeAmong(hidden, visible, 'c', 'a')).toEqual(['c', 'a', 'x', 'b', 'y']);
  });

  it('cuối: sau mục đang thấy cuối cùng, không đẩy qua mục bị ẩn', () => {
    expect(placeAmong(full, full, 'a', null)).toEqual(['b', 'c', 'd', 'a']);
    expect(placeAmong(hidden, visible, 'a', null)).toEqual(['x', 'b', 'y', 'c', 'a']);
  });

  it('mục tự làm mốc hoặc mốc lạ thì giữ nguyên', () => {
    expect(placeAmong(full, full, 'b', 'b')).toEqual(full);
    expect(placeAmong(full, full, 'b', 'khong-co')).toEqual(full);
  });
});

describe('stepAmong', () => {
  const hidden = ['a', 'x', 'b', 'y', 'c'];
  const visible = ['a', 'b', 'c'];

  it('dời một chỗ giữa các mục đang thấy', () => {
    expect(stepAmong(hidden, visible, 'b', -1)).toEqual(['b', 'a', 'x', 'y', 'c']);
    expect(stepAmong(hidden, visible, 'b', 1)).toEqual(['a', 'x', 'y', 'c', 'b']);
  });

  it('ở đầu hoặc cuối thì không dời, trả đúng danh sách đưa vào', () => {
    expect(stepAmong(hidden, visible, 'a', -1)).toBe(hidden);
    expect(stepAmong(hidden, visible, 'c', 1)).toBe(hidden);
  });
});

describe('dropSlot', () => {
  const centers = [
    { id: 'a', y: 10 },
    { id: 'b', y: 30 },
    { id: 'c', y: 50 },
  ];

  it('mục đứng ngay sau chỗ thả, hoặc null khi thả sau tất cả', () => {
    expect(dropSlot(centers, 5)).toBe('a');
    expect(dropSlot(centers, 20)).toBe('b');
    expect(dropSlot(centers, 55)).toBeNull();
    expect(dropSlot([], 5)).toBeNull();
  });
});

describe('columnDrop: thả node trên Mindmap', () => {
  const centers = [
    { id: 'a', y: 10 },
    { id: 'b', y: 30 },
  ];

  it('còn trong cột của mình thì theo vị trí dọc', () => {
    expect(columnDrop(centers, 5, 20, 240)).toBe('a');
    expect(columnDrop(centers, 20, -100, 240)).toBe('b');
    expect(columnDrop(centers, 99, 0, 240)).toBeNull();
  });

  it('lệch ra ngoài cột thì bỏ qua', () => {
    expect(columnDrop(centers, 5, 120, 240)).toBeUndefined();
    expect(columnDrop(centers, 5, -200, 240)).toBeUndefined();
  });
});

describe('sameList', () => {
  it('so từng phần tử theo thứ tự', () => {
    expect(sameList(['a', 'b'], ['a', 'b'])).toBe(true);
    expect(sameList(['a', 'b'], ['b', 'a'])).toBe(false);
    expect(sameList(['a'], ['a', 'b'])).toBe(false);
  });
});
