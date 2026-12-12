import { describe, expect, it } from 'vitest';
import { columnDrop, dropSlot, placeAmong, rankItems, sameList, stepAmong } from './order';
import { createSeed } from './seed';
import { buildTree } from './tree';
import type { Items } from './types';

const T1 = 's1-p1-e1-t1';
// Bốn Subtask của T1 theo thứ tự tạo.
const [U1, U2, U3, U4] = [1, 2, 3, 4].map((n) => `${T1}-u${n}`);
const tree = () => buildTree(createSeed());

describe('Rank: thứ tự theo lúc tạo', () => {
  it('không có rank thì theo thứ tự tạo, không theo ngày', () => {
    expect(tree().byId[T1].childIds).toEqual([U1, U2, U3, U4]);
  });

  it('rankItems đổi thứ tự của các mục cùng cha, không đụng mục khác', () => {
    const seed = createSeed();
    const next = rankItems(seed, [U3, U1, U2, U4]);
    expect(buildTree(next).byId[T1].childIds).toEqual([U3, U1, U2, U4]);
    expect(buildTree(next).byId['s1-p1-e1-t2'].childIds).toEqual(tree().byId['s1-p1-e1-t2'].childIds);
    expect(next.s1).toBe(seed.s1);
  });

  it('rankItems dùng lại đúng các giá trị rank đang có; trùng nhau thì vẫn ra đúng thứ tự', () => {
    const seed = createSeed();
    const ranked = { ...seed };
    [10, 20, 30, 40].forEach((rank, i) => (ranked[`${T1}-u${i + 1}`] = { ...seed[`${T1}-u${i + 1}`], rank }));
    const next = rankItems(ranked, [U4, U1, U2, U3]);
    expect([U4, U1, U2, U3].map((id) => next[id].rank)).toEqual([10, 20, 30, 40]);
    const same = { ...ranked, [U2]: { ...ranked[U2], rank: 10 } };
    expect(buildTree(rankItems(same, [U2, U1, U3, U4])).byId[T1].childIds).toEqual([U2, U1, U3, U4]);
  });

  it('mục mới (rank lớn nhất) đứng cuối; Space cũng theo rank', () => {
    const seed = createSeed();
    expect(buildTree(rankItems(seed, ['s2', 's1'])).rootIds).toEqual(['s2', 's1']);
    const items = { ...seed, ['constructor']: { ...seed.s1, id: 'constructor', uid: 9999, code: 'CTOR', rank: 100000 } };
    expect(buildTree(items as unknown as Items).rootIds.at(-1)).toBe('constructor');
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
