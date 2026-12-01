import { describe, expect, it } from 'vitest';
import { quickChild } from './quick';
import { createSeed } from './seed';
import { buildTree } from './tree';

const tree = buildTree(createSeed());

describe('quickChild', () => {
  it.each([
    ['s1-p1', 'Epic mới'],
    ['s1-p1-e1', 'Task mới'],
    ['s1-p1-e1-t1', 'Subtask mới'],
  ])('dưới %s tạo %s, ngày bằng cha, To Do', (parentId, name) => {
    const parent = tree.byId[parentId];
    expect(quickChild(parent, 'n-1')).toEqual({
      id: 'n-1',
      parentId,
      name,
      description: '',
      start: parent.start,
      end: parent.end,
      status: 'todo',
      urgent: false,
    });
  });

  // Space thêm Project cần key, Subtask không có cấp dưới.
  it.each(['s1', 's1-p1-e1-t1-u1'])('%s không tạo nhanh được', (id) => {
    expect(quickChild(tree.byId[id], 'n-1')).toBeNull();
  });
});
