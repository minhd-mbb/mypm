import { describe, expect, it } from 'vitest';
import { createSeed } from '../domain/seed';
import { applyToItems } from './apply';

const seed = createSeed();
const TASK = 's1-p1-e1-t1';

describe('applyToItems với create', () => {
  it('thêm mục con đúng cấp rồi áp patch', () => {
    const next = applyToItems(seed, [
      { op: 'create', id: 'n1', parentId: TASK, name: 'Mới', rank: 999 },
      { op: 'patch', id: 'n1', fields: { name: 'Đã đổi' } },
    ]);
    expect(next.n1).toMatchObject({ type: 'subtask', parentId: TASK, name: 'Đã đổi', status: 'todo', description: '', rank: 999 });
  });

  it('cha không còn hoặc mã đã có thì bỏ qua', () => {
    expect(applyToItems(seed, [{ op: 'create', id: 'n1', parentId: 'khong-co', name: 'x', rank: 1 }])).toBe(seed);
    expect(applyToItems(seed, [{ op: 'create', id: TASK, parentId: 's1-p1-e1', name: 'x', rank: 1 }])).toBe(seed);
  });
});
