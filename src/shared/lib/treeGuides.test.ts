import { describe, expect, it } from 'vitest';
import { treeGuides } from './treeGuides';

describe('treeGuides', () => {
  it('biết cấp cha nào còn kẻ tiếp và dòng nào là con cuối', () => {
    // gốc ─ A ─ A1 ─ A2 ─ B ─ B1
    expect(treeGuides([0, 1, 2, 2, 1, 2])).toEqual([
      { depth: 0, rails: [], last: true },
      { depth: 1, rails: [], last: false },
      { depth: 2, rails: [true], last: false },
      { depth: 2, rails: [true], last: true },
      { depth: 1, rails: [], last: true },
      { depth: 2, rails: [false], last: true },
    ]);
  });

  it('nhiều gốc: gốc trước không tính là con cuối', () => {
    expect(treeGuides([0, 1, 0]).map((g) => g.last)).toEqual([false, true, true]);
  });

  it('không có dòng nào', () => {
    expect(treeGuides([])).toEqual([]);
  });
});
