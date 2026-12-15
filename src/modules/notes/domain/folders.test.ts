import { describe, expect, it } from 'vitest';
import { canCreateIn, canMoveFolder, childrenOf, countInside, depthOf, parseFolders, pathTo, subtreeOf } from './folders';
import type { Folder } from './types';

const folder = (id: string, parentId: string | null, name = id, noteCount = 0): Folder => ({ id, parentId, name, noteCount });
/** a > b > c, và d ở gốc. */
const f = [folder('a', null, 'Công việc', 1), folder('b', 'a', 'Năm', 2), folder('c', 'b', 'Họp', 3), folder('d', null, 'Cá nhân')];

describe('cây folder của Notes', () => {
  it('cấp tính từ gốc Notes, gốc là 0', () => {
    expect([null, 'a', 'b', 'c', 'd'].map((id) => depthOf(f, id))).toEqual([0, 1, 2, 3, 1]);
  });

  it('con xếp theo tên tiếng Việt, đường dẫn đi từ gốc', () => {
    expect(childrenOf(f, null).map((x) => x.id)).toEqual(['d', 'a']);
    expect(pathTo(f, 'c').map((x) => x.id)).toEqual(['a', 'b', 'c']);
    expect(pathTo(f, null)).toEqual([]);
    expect(subtreeOf(f, 'a').sort()).toEqual(['a', 'b', 'c']);
  });

  it('chỉ tạo được folder con khi chưa ở cấp 3', () => {
    expect([null, 'a', 'b', 'c'].map((id) => canCreateIn(f, id))).toEqual([true, true, true, false]);
  });

  it('chuyển folder không được quá 3 cấp, không vào chính nó hay con của nó', () => {
    expect(canMoveFolder(f, 'a', 'd')).toBe(false);
    expect(canMoveFolder(f, 'b', 'd')).toBe(true);
    expect(canMoveFolder(f, 'a', 'b')).toBe(false);
    expect(canMoveFolder(f, 'a', 'a')).toBe(false);
    expect(canMoveFolder(f, 'c', null)).toBe(true);
    expect(canMoveFolder(f, 'khong-co', null)).toBe(false);
    expect(canMoveFolder(f, 'd', 'khong-co')).toBe(false);
  });

  it('đếm folder con và note trong cả nhánh', () => {
    expect(countInside(f, 'a')).toEqual({ folders: 2, notes: 6 });
    expect(countInside(f, 'd')).toEqual({ folders: 0, notes: 0 });
  });
});

describe('parseFolders: phản hồi API là dữ liệu không tin cậy', () => {
  it('nhận danh sách đúng', () => {
    expect(parseFolders(f)).toEqual(f);
    expect(parseFolders([])).toEqual([]);
  });

  it.each([
    ['không phải mảng', {}],
    ['thiếu tên', [{ id: 'a', parentId: null, noteCount: 0 }]],
    ['tên trống', [folder('a', null, '  ')]],
    ['mã sai', [folder('A B', null)]],
    ['số note âm', [folder('a', null, 'a', -1)]],
    ['trùng mã', [folder('a', null), folder('a', null)]],
    ['cha lạ', [folder('a', 'x')]],
    ['vòng lặp', [folder('a', 'b'), folder('b', 'a')]],
  ])('từ chối %s', (_, value) => {
    expect(parseFolders(value)).toBeNull();
  });
});
