import { describe, expect, it } from 'vitest';
import { ganttPeriods, sheetRows } from './exportSheet';
import { buildTree } from './tree';
import type { Item, Items } from './types';

const item = (id: string, parentId: string | null, extra: Partial<Item> = {}): Item => ({
  id,
  type: parentId ? 'task' : 'epic',
  parentId,
  name: id,
  description: '',
  status: 'todo',
  ...extra,
});
const items: Items = Object.fromEntries(
  [
    item('e', null),
    item('a', 'e', { name: '=1+1', assignee: 'An', urgent: true, start: '2026-10-05', end: '2026-10-07', status: 'in_progress', progress: 40 }),
    item('b', 'e', { end: '2026-10-20' }),
    item('c', 'e'),
  ].map((i) => [i.id, i]),
);
const tree = buildTree(items);
const rows = ['e', 'a', 'b', 'c'].map((id, i) => ({ node: tree.byId[id], depth: i ? 1 : 0, no: i ? `1.${i}` : '1' }));
const values = (row: ReturnType<typeof sheetRows>[number]) => row.map((cell) => cell?.value ?? null);

describe('dữ liệu xuất Excel', () => {
  it('tiêu đề và giá trị từng cột; ngày là ô kiểu ngày; tên luôn là chuỗi', () => {
    const data = sheetRows(rows);
    expect(values(data[0])).toEqual([
      'TT', 'Cấp', 'Công việc', 'Assignee', 'Trạng thái', 'Urgent', 'Bắt đầu', 'Kết thúc', 'Số ngày', '%',
    ]);
    expect(values(data[2])).toEqual([
      '1.1', 'Task', '=1+1', 'An', 'In Progress', 'Urgent', new Date('2026-10-05T00:00:00Z'), new Date('2026-10-07T00:00:00Z'), 3, 40,
    ]);
    expect(data[2][2]).toMatchObject({ type: String, indent: 1 });
    expect(data[2][6]).toMatchObject({ type: Date, format: 'dd/mm/yyyy' });
    expect(values(data[4]).slice(6, 9)).toEqual([null, null, null]);
  });

  const gantt = { today: '2026-10-06', holidays: new Set(['2026-10-02']) };
  const LEVEL = { epic: '#fef9c3', task: '#f1f5f9' };

  it('Gantt không quá 31 ngày: theo ngày, thêm 7 ngày trống phía trước', () => {
    const data = sheetRows(rows, gantt);
    const head = data[0].slice(10);
    // Sớm nhất 05/10, muộn nhất 20/10.
    expect(head[0]?.value).toBe('28/09');
    expect(head.at(-1)?.value).toBe('20/10');
    expect(head).toHaveLength(23);
    const color = (label: string) => head.find((cell) => cell?.value === label)!.backgroundColor;
    // Ngày lễ, thứ Bảy, Chủ Nhật vàng nhạt; hôm nay tím nhạt; ngày thường màu tiêu đề.
    expect([color('02/10'), color('03/10'), color('04/10')]).toEqual(['#fef08a', '#fef08a', '#fef08a']);
    expect(color('06/10')).toBe('#e9d5ff');
    expect(color('07/10')).toBe('#e2e8f0');
  });

  it('nền dòng theo cấp; một ngày tô một ô; không có ngày thì không màu, không vẽ', () => {
    const data = sheetRows(rows, gantt);
    const day = (row: number, label: string) => data[row][10 + data[0].slice(10).findIndex((c) => c?.value === label)];
    expect(data[1][0]?.backgroundColor).toBe(LEVEL.epic);
    expect(data[2][0]?.backgroundColor).toBe(LEVEL.task);
    expect(data[2][2]?.backgroundColor).toBe(LEVEL.task);
    expect(day(2, '05/10')?.backgroundColor).toBe('#93c5fd');
    expect(day(2, '08/10')?.backgroundColor).toBe(LEVEL.task);
    // Chỉ có ngày kết thúc: đúng một ô tô màu.
    expect(data[3].slice(10).filter((c) => c?.backgroundColor !== LEVEL.task)).toHaveLength(1);
    expect(day(3, '20/10')?.backgroundColor).toBe('#94a3b8');
    expect(data[4].every((c) => !c?.backgroundColor)).toBe(true);
  });

  it('dài hơn 31 ngày thì theo tuần, thêm một tuần trống', () => {
    const long = buildTree({ ...items, b: { ...items.b, end: '2026-11-20' } });
    const data = sheetRows(rows.map((r) => ({ ...r, node: long.byId[r.node.id] })), gantt);
    expect(data[0].slice(10, 13).map((c) => c?.value)).toEqual(['28/09', '05/10', '12/10']);
    expect(data[0].slice(10).every((c) => c?.backgroundColor === '#e2e8f0')).toBe(true);
  });

  it('Subtask và xuất Danh sách không có màu nền', () => {
    const sub = buildTree({ ...items, a: { ...items.a, type: 'subtask' } });
    const only = [{ node: sub.byId.a, depth: 0, no: '1' }];
    expect(sheetRows(only, gantt)[1][0]?.backgroundColor).toBeUndefined();
    expect(sheetRows(rows)[2][0]?.backgroundColor).toBeUndefined();
  });

  it('đơn vị ngày, tháng; quá nhiều cột thì lên đơn vị thô hơn', () => {
    expect(ganttPeriods('2026-10-30', '2026-11-02', 'day').map((p) => p.label)).toEqual(['30/10', '31/10', '01/11', '02/11']);
    expect(ganttPeriods('2026-10-30', '2026-11-02', 'month').map((p) => p.label)).toEqual(['10/2026', '11/2026']);
    const long = ganttPeriods('2020-01-01', '2029-12-31', 'day');
    expect(long.length).toBeLessThanOrEqual(1000);
    expect(long.length).toBeGreaterThan(100);
  });

  it('không mục nào có ngày thì không thêm cột thời gian', () => {
    const only = [{ node: tree.byId.c, depth: 0, no: '1' }];
    expect(sheetRows(only, { today: '2026-10-06', holidays: new Set() })[0]).toHaveLength(10);
  });
});
