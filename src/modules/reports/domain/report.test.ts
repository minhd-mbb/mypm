import { describe, expect, it } from 'vitest';
import { buildTree, type CheckInRow, type Items } from '../../projects';
import { buildReport, filterJournal, journalByDay, visibleRows } from './report';

const item = (id: string, type: Items[string]['type'], parentId: string | null, name: string) => ({
  id,
  type,
  parentId,
  name,
  description: '',
  start: '2026-01-01',
  end: '2026-01-01',
  status: 'todo' as const,
});
const items: Items = Object.fromEntries(
  [
    item('s1', 'space', null, 'Học tập'),
    item('p1', 'project', 's1', 'Luận văn'),
    item('p2', 'project', 's1', 'Ngoại ngữ'),
    item('e1', 'epic', 'p1', 'Chương 1'),
    item('t1', 'task', 'e1', 'Viết đề cương'),
    item('e2', 'epic', 'p2', 'Học từ vựng'),
  ].map((value) => [value.id, value]),
);
const tree = buildTree(items);
const DAYS = ['2026-11-30', '2026-12-01', '2026-12-02'];
/** Giờ theo máy chạy test, nên ngày và giờ mong đợi không phụ thuộc múi giờ. */
const at = (day: string, time: string) => new Date(`${day}T${time}:00`).toISOString();
let next = 0;
const row = (itemId: string, day: string, time: string, note = ''): CheckInRow => ({ id: ++next, itemId, at: at(day, time), note });

const rows = [
  row('e2', '2026-12-01', '21:00'),
  row('t1', '2026-12-02', '09:10', 'xong mục 1'),
  row('t1', '2026-12-02', '15:30', 'sửa mục 2'),
  row('t1', '2026-11-30', '23:59'),
  row('s1', '2026-12-01', '00:00'),
  row('p1', '2026-12-01', '08:00'),
  row('khong-co', '2026-12-01', '08:00'),
  row('t1', '2026-12-03', '00:00', 'ngoài kỳ'),
];
const report = buildReport(rows, tree, DAYS);

describe('buildReport', () => {
  it('ba con số chỉ tính mục còn trong cây và ngày trong kỳ', () => {
    expect([report.total, report.activeDays, report.itemCount]).toEqual([6, 3, 4]);
    expect(report.dayTotals).toEqual([1, 3, 2]);
  });

  it('hàng theo cây từ Space xuống, đúng thứ tự; cấp trên không có check-in riêng vẫn có hàng', () => {
    expect(report.rows.map((r) => [r.itemId, r.depth, r.hasChildren])).toEqual([
      ['s1', 0, true],
      ['p1', 1, true],
      ['e1', 2, true],
      ['t1', 3, false],
      ['p2', 1, true],
      ['e2', 2, false],
    ]);
  });

  it('mỗi hàng cộng cả của mình lẫn cấp dưới, theo ngày giờ máy', () => {
    const at = (id: string) => report.rows.find((r) => r.itemId === id)!;
    expect(at('s1')).toMatchObject({ counts: [1, 3, 2], total: 6 });
    expect(at('p1')).toMatchObject({ counts: [1, 1, 2], total: 4 });
    expect(at('e1')).toMatchObject({ counts: [1, 0, 2], total: 3 });
    expect(at('t1')).toMatchObject({
      name: 'Viết đề cương',
      path: 'Học tập / Luận văn / Chương 1 / Viết đề cương',
      type: 'task',
      ancestors: ['s1', 'p1', 'e1'],
      counts: [1, 0, 2],
      total: 3,
    });
  });

  it('đường nối: mỗi cấp cho biết còn anh em phía dưới hay không', () => {
    expect(report.rows.map((r) => r.lines)).toEqual([[], [true], [true, false], [true, false, false], [false], [false, false]]);
  });

  it('nhật ký mới trước, có ngày, giờ máy và ghi chú', () => {
    expect(report.journal.map((entry) => [entry.day, entry.time, entry.itemId]).slice(0, 3)).toEqual([
      ['2026-12-02', '15:30', 't1'],
      ['2026-12-02', '09:10', 't1'],
      ['2026-12-01', '21:00', 'e2'],
    ]);
    expect(report.journal[0]).toMatchObject({ name: 'Viết đề cương', note: 'sửa mục 2' });
  });

  it('không có gì thì rỗng', () => {
    expect(buildReport([], tree, DAYS)).toEqual({
      total: 0,
      activeDays: 0,
      itemCount: 0,
      dayTotals: [0, 0, 0],
      rows: [],
      journal: [],
    });
  });
});

describe('đóng mở cây', () => {
  const task = [item('s1', 'space', null, 'S'), item('t', 'task', 's1', 'T'), item('u', 'subtask', 't', 'U')];
  const small = buildReport(
    [row('u', '2026-12-01', '08:00')],
    buildTree(Object.fromEntries(task.map((value) => [value.id, value]))),
    DAYS,
  );
  const ids = (open: Record<string, boolean>) => visibleRows(small.rows, open).map((r) => r.itemId);

  it('mặc định mở tới Task: Subtask ẩn', () => expect(ids({})).toEqual(['s1', 't']));
  it('mở Task thì thấy Subtask; đóng cấp trên thì ẩn cả nhánh', () => {
    expect(ids({ t: true })).toEqual(['s1', 't', 'u']);
    expect(ids({ s1: false, t: true })).toEqual(['s1']);
  });
});

describe('lọc nhật ký', () => {
  it('theo mục, theo ngày, hoặc cả hai', () => {
    expect(filterJournal(report.journal, {})).toHaveLength(6);
    expect(filterJournal(report.journal, { itemId: 't1' })).toHaveLength(3);
    expect(filterJournal(report.journal, { day: '2026-12-01' })).toHaveLength(3);
    expect(filterJournal(report.journal, { itemId: 't1', day: '2026-12-02' })).toHaveLength(2);
    // Lọc theo cấp trên thì gồm cả cấp dưới.
    expect(filterJournal(report.journal, { itemId: 'p1' })).toHaveLength(4);
  });

  it('gộp theo ngày giữ thứ tự mới trước', () => {
    expect(journalByDay(report.journal).map((group) => [group.day, group.entries.length])).toEqual([
      ['2026-12-02', 2],
      ['2026-12-01', 3],
      ['2026-11-30', 1],
    ]);
  });
});
