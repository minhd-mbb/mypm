import { describe, expect, it } from 'vitest';
import { buildTree, type Items } from '../../projects';
import { buildDue, DUE_FILTERS, readFilter, type DueFilter } from './due';

/** Thứ Hai 14/12/2026; tuần này tới Chủ nhật 20/12, tuần sau 21–27/12. */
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

const base = [item('S', 'space', null), item('P', 'project', 'S'), item('E', 'epic', 'P')];
const treeOf = (tasks: Items[string][]) => buildTree(Object.fromEntries([...base, ...tasks].map((i) => [i.id, i])));

const run = (tasks: Items[string][], options: Partial<Parameters<typeof buildDue>[0]> = {}) =>
  buildDue({
    tree: treeOf(tasks),
    today: TODAY,
    scopeId: null,
    checkedIds: new Set<string>(),
    canCheckIn: () => true,
    ...options,
  });

const task = (id: string, extra: Extra = {}) => item(id, 'task', 'E', extra);
const ids = (result: ReturnType<typeof buildDue>, filter: DueFilter) => result[filter].map((row) => row.node.id);

describe('tiêu chí hạn', () => {
  it('chia theo ngày kết thúc: quá hạn, hôm nay, tuần này, tuần sau, chưa có hạn', () => {
    const result = run([
      task('cu', { end: '2026-12-13' }),
      task('nay', { end: TODAY }),
      task('cn', { end: '2026-12-20' }),
      task('t2sau', { end: '2026-12-21' }),
      task('cnsau', { end: '2026-12-27' }),
      task('xa', { end: '2026-12-28' }),
      task('trong'),
    ]);
    expect(ids(result, 'overdue')).toEqual(['cu']);
    expect(ids(result, 'today')).toEqual(['nay']);
    expect(ids(result, 'week')).toEqual(['nay', 'cn']);
    expect(ids(result, 'next-week')).toEqual(['t2sau', 'cnsau']);
    expect(ids(result, 'no-end')).toEqual(['trong']);
  });

  it('hôm nay là Chủ nhật thì tuần này chỉ còn hôm nay', () => {
    const result = run([task('cn', { end: '2026-12-20' }), task('mai', { end: '2026-12-21' })], { today: '2026-12-20' });
    expect(ids(result, 'week')).toEqual(['cn']);
    expect(ids(result, 'next-week')).toEqual(['mai']);
  });

  it('bỏ mục Done, Cancelled; giữ mục Hold', () => {
    const result = run([
      task('xong', { end: '2026-12-01', status: 'done' }),
      task('huy', { end: '2026-12-01', status: 'cancelled' }),
      task('cho', { end: '2026-12-01', status: 'pending' }),
    ]);
    expect(ids(result, 'overdue')).toEqual(['cho']);
    expect(ids(result, 'hold')).toEqual(['cho']);
  });

  it('chỉ tính Epic, Task, Subtask không có cấp dưới; Space, Project rỗng không tính', () => {
    const result = run([
      item('P2', 'project', 'S'),
      item('E2', 'epic', 'P'),
      task('T'),
      item('U', 'subtask', 'T'),
    ]);
    expect(ids(result, 'no-end')).toEqual(['E2', 'U']);
  });

  it('trễ bắt đầu: To Do và ngày bắt đầu trước hôm nay', () => {
    const result = run([
      task('tre', { start: '2026-12-13' }),
      task('nay', { start: TODAY }),
      task('lam', { start: '2026-12-01', status: 'in_progress' }),
    ]);
    expect(ids(result, 'late-start')).toEqual(['tre']);
  });

  it('nguy cơ trễ: hạn từ hôm nay đến +7 ngày và dưới 50%', () => {
    const doing = (id: string, end: string, progress: number) => task(id, { end, progress, status: 'in_progress' });
    const result = run([
      doing('bay', '2026-12-21', 49),
      doing('nua', '2026-12-16', 50),
      doing('tam', '2026-12-22', 0),
      doing('qua', '2026-12-13', 0),
      task('chua', { end: TODAY }),
    ]);
    expect(ids(result, 'at-risk')).toEqual(['chua', 'bay']);
  });

  it('đang chờ: mục trước của mục hoặc của cấp trên chưa đóng', () => {
    const result = run([
      task('truoc'),
      task('sau', { predecessorId: 'truoc' }),
      item('con', 'subtask', 'sau'),
      task('xong', { status: 'done' }),
      task('thong', { predecessorId: 'xong' }),
    ]);
    expect(ids(result, 'blocked')).toEqual(['con']);
    expect(result.blocked[0].blocker).toBe('truoc');
  });

  it('lâu không check-in: In Progress bắt đầu từ 7 ngày trước, chưa check-in, có quyền sửa', () => {
    const doing = (id: string, start?: string) => task(id, { start, status: 'in_progress' });
    const tasks = [
      doing('cu', '2026-12-07'),
      doing('moi', '2026-12-08'),
      doing('khongngay'),
      doing('daco', '2026-12-01'),
      doing('chixem', '2026-12-01'),
      task('todo', { start: '2026-12-01' }),
    ];
    const result = run(tasks, { checkedIds: new Set(['daco']), canCheckIn: (id) => id !== 'chixem' });
    expect(ids(result, 'stale')).toEqual(['cu', 'khongngay']);
  });

  it('chỉ node đang chọn và cấp dưới; mã lạ thì tính tất cả; đường dẫn không gồm chính mục', () => {
    const tasks = [item('E2', 'epic', 'P'), task('trongE'), item('trongE2', 'task', 'E2')];
    expect(ids(run(tasks, { scopeId: 'E2' }), 'no-end')).toEqual(['trongE2']);
    expect(ids(run(tasks, { scopeId: 'constructor' }), 'no-end')).toHaveLength(2);
    expect(run(tasks, { scopeId: 'E2' })['no-end'][0].path).toBe('S / P / E2');
  });

  it('xếp hạn gần trước, chưa có ngày xuống cuối, rồi theo tên', () => {
    const result = run([
      task('b', { start: '2026-12-01' }),
      task('a', { start: '2026-12-01', end: '2026-12-30' }),
      task('c', { start: '2026-12-01', end: '2026-12-15' }),
      task('Â', { start: '2026-12-01' }),
    ]);
    expect(ids(result, 'late-start')).toEqual(['c', 'a', 'Â', 'b']);
  });

  it('mười tiêu chí đúng thứ tự; giá trị lạ trên URL về Quá hạn', () => {
    expect(DUE_FILTERS.map((f) => f.value)).toEqual([
      'overdue', 'today', 'week', 'next-week', 'late-start', 'no-end', 'at-risk', 'hold', 'blocked', 'stale',
    ]);
    expect(readFilter('hold')).toBe('hold');
    expect(readFilter('constructor')).toBe('overdue');
    expect(readFilter(null)).toBe('overdue');
  });
});
