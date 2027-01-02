import { describe, expect, it } from 'vitest';
import { DUE_RULES, openCounts, openLeaves, WARN_DAYS } from './dueRules';
import { buildTree } from './tree';
import type { Items } from './types';

const TODAY = '2026-12-14';
type Extra = Partial<Items[string]>;
const item = (id: string, type: Items[string]['type'], parentId: string | null, extra: Extra = {}): Items[string] => ({
  id,
  type,
  parentId,
  name: id,
  description: '',
  status: 'todo',
  ...extra,
});
const treeOf = (list: Items[string][]) => buildTree(Object.fromEntries(list.map((i) => [i.id, i])));
const base = [item('S', 'space', null), item('P', 'project', 'S'), item('E', 'epic', 'P')];
const context = { today: TODAY, checkedIds: new Set<string>(), canCheckIn: () => true };
const leaf = (extra: Extra) => openLeaves(treeOf([...base, item('t', 'task', 'E', extra)]), null)[0].node;

describe('openLeaves', () => {
  it('lấy việc cuối nhánh từ cấp Epic, chưa đóng, kèm đường dẫn, gần hạn trước', () => {
    const tree = treeOf([
      ...base,
      item('muon', 'task', 'E', { end: '2026-12-20' }),
      item('som', 'task', 'E', { end: '2026-12-15' }),
      item('khong', 'task', 'E'),
      item('xong', 'task', 'E', { status: 'done' }),
      // Project không có cấp dưới không phải là "việc".
      item('P2', 'project', 'S'),
    ]);
    expect(openLeaves(tree, null).map((row) => row.node.id)).toEqual(['som', 'muon', 'khong']);
    expect(openLeaves(tree, null)[0].path).toBe('S / P / E');
  });
});

describe('DUE_RULES', () => {
  it('quá hạn, đến hạn hôm nay, Hold', () => {
    expect(DUE_RULES.overdue(leaf({ end: '2026-12-13' }), context)).toBe(true);
    expect(DUE_RULES.overdue(leaf({ end: TODAY }), context)).toBe(false);
    expect(DUE_RULES.today(leaf({ end: TODAY }), context)).toBe(true);
    expect(DUE_RULES.hold(leaf({ status: 'pending' }), context)).toBe(true);
    expect(DUE_RULES.hold(leaf({}), context)).toBe(false);
  });

  it(`lâu chưa check-in: In Progress, bắt đầu từ ${WARN_DAYS} ngày trước, chưa check-in, được check-in`, () => {
    const old = leaf({ status: 'in_progress', start: '2026-12-07' });
    expect(DUE_RULES.stale(old, context)).toBe(true);
    expect(DUE_RULES.stale(leaf({ status: 'in_progress', start: '2026-12-08' }), context)).toBe(false);
    expect(DUE_RULES.stale(old, { ...context, checkedIds: new Set(['t']) })).toBe(false);
    expect(DUE_RULES.stale(old, { ...context, canCheckIn: () => false })).toBe(false);
    expect(DUE_RULES.stale(leaf({ status: 'todo', start: '2026-12-01' }), context)).toBe(false);
  });
});

describe('openCounts', () => {
  it('đếm việc cuối nhánh chưa đóng dưới mỗi node; không có thì không có khóa', () => {
    const tree = treeOf([
      ...base,
      item('t1', 'task', 'E'),
      item('u1', 'subtask', 't1'),
      item('u2', 'subtask', 't1', { status: 'done' }),
      item('t2', 'task', 'E'),
      item('P2', 'project', 'S'),
    ]);
    expect(openCounts(tree)).toEqual({ S: 2, P: 2, E: 2, t1: 1 });
  });
});
