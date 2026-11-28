import { describe, expect, it } from 'vitest';
import { applyToItems } from '../sync/apply';
import { diffItems } from '../sync/diff';
import { addItem, childTypeOf, isLastSpace, removeSubtree } from './remove';
import { createSeed } from './seed';
import { buildTree, subtreeIds } from './tree';
import type { Item } from './types';

const seed = createSeed();
const TASK = 's1-p1-e1-t1';

describe('cấp dưới', () => {
  it.each([
    ['space', 'project'],
    ['project', 'epic'],
    ['epic', 'task'],
    ['task', 'subtask'],
    ['subtask', null],
  ] as const)('dưới %s là %s', (type, child) => expect(childTypeOf(type)).toBe(child));
});

describe('xóa nhánh', () => {
  it('xóa mục cùng toàn bộ cấp dưới, mục khác giữ nguyên', () => {
    const gone = subtreeIds(buildTree(seed), 's1-p1-e1');
    const next = removeSubtree(seed, 's1-p1-e1');
    expect(Object.keys(next)).toHaveLength(Object.keys(seed).length - gone.length);
    expect(gone.some((id) => id in next)).toBe(false);
    expect(next.s2).toBe(seed.s2);
  });

  it('cha giữ số đã cấp, dù mục bị xóa mang số lớn nhất', () => {
    const items = { ...seed, [TASK]: { ...seed[TASK], lastChildNo: undefined } };
    expect(removeSubtree(items, `${TASK}-u4`)[TASK].lastChildNo).toBe(seed[`${TASK}-u4`].no);
  });

  it('cha mất con cuối cùng thì giữ ngày và trạng thái đã tính', () => {
    let items = seed;
    for (const u of [1, 2, 3]) items = removeSubtree(items, `${TASK}-u${u}`);
    const before = buildTree(items).byId[TASK];
    const next = removeSubtree(items, `${TASK}-u4`);
    expect(next[TASK]).toMatchObject({ start: before.start, end: before.end, status: before.status });
  });

  it('mục không tồn tại thì không đổi', () => {
    expect(removeSubtree(seed, 'khong-co')).toBe(seed);
  });

  it('Space cuối cùng', () => {
    expect(isLastSpace(seed, 's1')).toBe(false);
    expect(isLastSpace(removeSubtree(seed, 's2'), 's1')).toBe(true);
    expect(isLastSpace(removeSubtree(seed, 's2'), 's1-p1')).toBe(false);
  });
});

describe('thay đổi gửi đi', () => {
  it('chỉ gửi gốc của nhánh bị xóa', () => {
    const changes = diffItems(seed, removeSubtree(seed, 's1-p1-e1'));
    expect(changes.filter((c) => c.op === 'delete')).toEqual([{ op: 'delete', id: 's1-p1-e1' }]);
  });

  it('áp lại thay đổi cho cùng kết quả', () => {
    let items = seed;
    for (const u of [1, 2, 3]) items = removeSubtree(items, `${TASK}-u${u}`);
    const next = removeSubtree(items, `${TASK}-u4`);
    const applied = applyToItems(items, diffItems(items, next));
    expect(Object.keys(applied)).toEqual(Object.keys(next));
    expect(applied[TASK]).toMatchObject({ start: next[TASK].start, end: next[TASK].end, status: next[TASK].status });
  });

  it('xóa mục đã không còn thì bỏ qua', () => {
    expect(applyToItems(seed, [{ op: 'delete', id: 'khong-co' }])).toBe(seed);
  });
});

describe('thêm mục', () => {
  const added: Item = {
    id: 'n-1',
    type: 'subtask',
    parentId: TASK,
    name: 'Mới',
    description: '',
    start: '2026-09-01',
    end: '2026-09-02',
    status: 'todo',
    uid: 999,
    no: 5,
  };

  it('mục mới đứng cuối, cha ghi số đã cấp', () => {
    const next = addItem(seed, added);
    expect(buildTree(next).byId[TASK].childIds.at(-1)).toBe('n-1');
    expect(next[TASK].lastChildNo).toBe(5);
  });

  it('thêm lại mục đã có thì chỉ cập nhật', () => {
    const next = addItem(addItem(seed, added), added);
    expect(buildTree(next).byId[TASK].childIds.filter((id) => id === 'n-1')).toHaveLength(1);
  });
});
