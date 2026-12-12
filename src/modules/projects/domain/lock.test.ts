import { describe, expect, it } from 'vitest';
import { clampScope, lockTree, validLock } from './lock';
import { createSeed } from './seed';
import { buildTree, subtreeIds } from './tree';

const items = createSeed();
const tree = buildTree(items);

describe('khóa phạm vi', () => {
  it('chỉ khóa được Space, Project, Epic đang có', () => {
    for (const id of ['s1', 's1-p1', 's1-p1-e1']) expect(validLock(items, id)).toBe(id);
    for (const id of ['s1-p1-e1-t1', 'khong-co', 'constructor', '', null]) expect(validLock(items, id)).toBeNull();
  });

  it('phạm vi ngoài vùng khóa hoặc không hợp lệ thì về node khóa', () => {
    expect(clampScope(items, 's1-p1', 's1-p1-e1')).toBe('s1-p1-e1');
    expect(clampScope(items, 's1-p1', 's1-p1')).toBe('s1-p1');
    for (const wanted of ['s1', 's1-p2', 'khong-co', 'constructor', null]) {
      expect(clampScope(items, 's1-p1', wanted)).toBe('s1-p1');
    }
    expect(clampScope(items, null, 's1-p2')).toBe('s1-p2');
    expect(clampScope(items, null, 'khong-co')).toBeNull();
  });

  it('cây bị khóa chỉ còn nhánh đó, gốc không còn cha', () => {
    const locked = lockTree(tree, 's1-p1');
    expect(locked.rootIds).toEqual(['s1-p1']);
    expect(Object.keys(locked.byId).sort()).toEqual(subtreeIds(tree, 's1-p1').sort());
    expect(locked.byId['s1-p1'].parentId).toBeNull();
    // Cây gốc không bị sửa.
    expect(tree.byId['s1-p1'].parentId).toBe('s1');
  });

  it('không khóa thì giữ nguyên cây', () => {
    expect(lockTree(tree, null)).toBe(tree);
    expect(lockTree(tree, 'khong-co')).toBe(tree);
  });
});
