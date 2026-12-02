import { describe, expect, it } from 'vitest';
import { setLeafProgress } from '../domain/progress';
import { createSeed } from '../domain/seed';
import { restoreStatuses, setSubtreeStatus, setUrgent } from '../domain/status';
import { moveItem, setLeafDates, shiftSubtree } from '../domain/tree';
import type { Items } from '../domain/types';
import { applyToItems } from './apply';
import { diffItems } from './diff';
import { isTextChange } from './policy';

const seed = createSeed();
const LEAF = 's1-p1-e1-t1-u1';
const TASK = 's1-p1-e1-t1';
const edit = (patch: object, id = LEAF): Items => ({ ...seed, [id]: { ...seed[id], ...patch } });

describe('diffItems', () => {
  it('không đổi gì thì rỗng', () => {
    expect(diffItems(seed, { ...seed })).toEqual([]);
  });

  it('chỉ gửi trường đã đổi', () => {
    expect(diffItems(seed, edit({ name: 'Mới', status: 'pending' }))).toEqual([
      { op: 'patch', id: LEAF, fields: { name: 'Mới', status: 'pending' } },
    ]);
  });

  it('đổi % gửi kèm trạng thái, về 0 vẫn gửi', () => {
    const todo = edit({ status: 'todo', progress: undefined });
    const half = setLeafProgress(todo, LEAF, 40);
    expect(diffItems(todo, half)).toEqual([{ op: 'patch', id: LEAF, fields: { status: 'in_progress', progress: 40 } }]);
    expect(diffItems(half, setLeafProgress(half, LEAF, 0))).toEqual([{ op: 'patch', id: LEAF, fields: { progress: 0 } }]);
  });

  it('đổi Assignee thì gửi, xóa trắng gửi chuỗi rỗng, gửi ngay như tên', () => {
    const named = edit({ assignee: 'An' });
    expect(diffItems(seed, named)).toEqual([{ op: 'patch', id: LEAF, fields: { assignee: 'An' } }]);
    expect(diffItems(named, edit({ assignee: '' }))).toEqual([{ op: 'patch', id: LEAF, fields: { assignee: '' } }]);
    expect(isTextChange(diffItems(seed, named)[0])).toBe(true);
  });

  it('vắng Assignee và rỗng là như nhau', () => {
    expect(diffItems(seed, edit({ assignee: '' }))).toEqual([]);
  });

  it('vắng progress và 0 là như nhau', () => {
    expect(diffItems(edit({ progress: undefined }), edit({ progress: 0 }))).toEqual([]);
  });

  it('bật và tắt Urgent', () => {
    // Mục đã Done không bật được Urgent, nên mở lại trước.
    const open = edit({ status: 'todo' });
    const on = setUrgent(open, LEAF, true);
    expect(diffItems(open, on)).toEqual([{ op: 'patch', id: LEAF, fields: { urgent: true } }]);
    expect(diffItems(on, setUrgent(on, LEAF, false))).toEqual([{ op: 'patch', id: LEAF, fields: { urgent: false } }]);
  });

  it('đổi ngày và dời cả nhánh', () => {
    expect(diffItems(seed, setLeafDates(seed, LEAF, '2027-01-01', '2027-01-02'))).toEqual([
      { op: 'patch', id: LEAF, fields: { start: '2027-01-01', end: '2027-01-02' } },
    ]);
    const shifted = diffItems(seed, shiftSubtree(seed, TASK, 3));
    expect(shifted).toHaveLength(5);
    expect(shifted.every((c) => c.op === 'patch')).toBe(true);
  });

  it('chuyển cha sinh move đứng trước patch', () => {
    const changes = diffItems(seed, moveItem(seed, TASK, 's1-p1-e2'));
    expect(changes[0]).toEqual({ op: 'move', id: TASK, parentId: 's1-p1-e2' });
    expect(changes.slice(1).every((c) => c.op === 'patch')).toBe(true);
  });

  it('cha hết con được gửi trạng thái, ngày đã giữ lại', () => {
    let items = seed;
    for (let u = 1; u <= 3; u++) items = moveItem(items, `${TASK}-u${u}`, 's1-p1-e1-t2');
    const after = moveItem(items, `${TASK}-u4`, 's1-p1-e1-t2');
    const parent = diffItems(items, after).find((c) => c.op === 'patch' && c.id === TASK);
    expect(parent).toBeDefined();
  });

  it('hoàn tác sinh gói ngược', () => {
    const result = setSubtreeStatus(seed, TASK, 'cancelled');
    const back = restoreStatuses(result.items, result.previous);
    const changes = diffItems(result.items, back);
    expect(changes.length).toBeGreaterThan(0);
    expect(applyToItems(result.items, changes)).toEqual(back);
  });

  it('không bao giờ gửi ID, key hay số', () => {
    const text = JSON.stringify(diffItems(seed, moveItem(seed, TASK, 's1-p1-e2')));
    expect(text).not.toMatch(/"(uid|no|lastChildNo|code)"/);
  });
});

describe('applyToItems', () => {
  it('áp gói lên dữ liệu cho đúng kết quả', () => {
    const after = moveItem(setUrgent(edit({ name: 'Mới' }), LEAF, true), TASK, 's1-p1-e2');
    expect(applyToItems(seed, diffItems(seed, after))).toEqual(after);
  });

  it('progress 0 thì mục không còn trường đó', () => {
    const items = edit({ status: 'in_progress', progress: 40 });
    const next = applyToItems(items, [{ op: 'patch', id: LEAF, fields: { progress: 0 } }]);
    expect('progress' in next[LEAF]).toBe(false);
  });

  it('bỏ qua mục không còn', () => {
    expect(applyToItems(seed, [{ op: 'patch', id: 'khong-co', fields: { name: 'x' } }])).toEqual(seed);
  });
});
