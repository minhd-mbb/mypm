import { describe, expect, it } from 'vitest';
import { canBulk, MAX_BULK_LINES, parseBulk, type BulkRow } from './bulk';

const parent = { start: '2026-10-01', end: '2026-10-31' };
const today = '2026-11-29';
const parse = (text: string, type: 'epic' | 'task' | 'subtask' = 'epic') => parseBulk(text, { type, parent, today });
const one = (text: string): BulkRow => parse(text).rows[0];
const dates = (text: string) => {
  const row = one(text);
  return [row.name, row.start, row.end, row.error];
};

describe('canBulk', () => {
  it('chỉ Epic, Task, Subtask', () => {
    expect(['space', 'project', 'epic', 'task', 'subtask'].map((t) => canBulk(t as 'epic'))).toEqual([
      false,
      false,
      true,
      true,
      true,
    ]);
  });
});

describe('cấp theo số dấu', () => {
  it('ví dụ của đặc tả', () => {
    const { rows } = parse(
      ['Epic A', '-Việc 1', '--Việc 2', '-Việc 3', 'Epic B', '--Việc 4', '-Việc 5', '--Việc 6'].join('\n'),
    );
    expect(rows.map((r) => [r.name, r.type, r.parent])).toEqual([
      ['Epic A', 'epic', null],
      ['Việc 1', 'task', 0],
      ['Việc 2', 'subtask', 1],
      ['Việc 3', 'task', 0],
      ['Epic B', 'epic', null],
      ['Việc 4', null, null],
      ['Việc 5', 'task', 4],
      ['Việc 6', 'subtask', 6],
    ]);
    expect(rows.filter((r) => r.error).map((r) => r.line)).toEqual([6]);
    expect(rows[5].error).toContain('cấp ngay trên');
  });

  it('bỏ dòng trống nhưng giữ số dòng thật; bỏ khoảng trắng quanh dấu', () => {
    const { rows } = parse('\n  A  \n\n -   B  \r\n');
    expect(rows.map((r) => [r.line, r.name, r.depth])).toEqual([
      [2, 'A', 0],
      [4, 'B', 1],
    ]);
  });

  it.each([
    ['dòng đầu có dấu', '-A', 'epic', 1],
    ['nhảy cấp', 'A\n--B', 'epic', 2],
    ['ba dấu', 'A\n-B\n--C\n---D', 'epic', 4],
    ['Task chỉ sâu thêm một cấp', 'A\n-B\n--C', 'task', 3],
    ['Subtask không có cấp dưới', 'A\n-B', 'subtask', 2],
  ] as const)('lỗi: %s', (_, text, type, line) => {
    const bad = parse(text, type).rows.filter((r) => r.error);
    expect(bad.map((r) => r.line)).toEqual([line]);
  });

  it('dòng lỗi cấp không làm cha; dòng lỗi ngày vẫn làm cha', () => {
    const level = parse('A\n--B\n--C').rows;
    expect(level.map((r) => r.error !== null)).toEqual([false, true, true]);
    const date = parse('A, 31/02\n-B').rows;
    expect(date.map((r) => r.error !== null)).toEqual([true, false]);
    expect(date[1].parent).toBe(0);
  });
});

describe('tách trường', () => {
  it.each([
    ['Chỉ tiêu đề', 'Chỉ tiêu đề', '2026-10-01', '2026-10-31'],
    ['A, 5/10', 'A', '2026-10-05', '2026-10-31'],
    // Bắt đầu sau ngày kết thúc của cha thì kết thúc bằng bắt đầu.
    ['A, 05/11', 'A', '2026-11-05', '2026-11-05'],
    ['A, 05/10, 15/10', 'A', '2026-10-05', '2026-10-15'],
    ['A, 05/10, 3', 'A', '2026-10-05', '2026-10-07'],
    ['A, 05/10, 07/10, 3', 'A', '2026-10-05', '2026-10-07'],
    ['A, 3', 'A', '2026-10-01', '2026-10-03'],
    // Phần để trống giữ chỗ.
    ['A, , 15/10', 'A', '2026-10-01', '2026-10-15'],
    ['A, , 15/09', 'A', '2026-09-15', '2026-09-15'],
    ['A, , 15/10, 3', 'A', '2026-10-13', '2026-10-15'],
    ['A, , , 3', 'A', '2026-10-01', '2026-10-03'],
    ['A, 5/10/27', 'A', '2027-10-05', '2027-10-05'],
    ['A, 05-10-2026, 06.10.2026', 'A', '2026-10-05', '2026-10-06'],
    ['A,', 'A', '2026-10-01', '2026-10-31'],
    ['Họp nhóm, thiết kế, 05/10', 'Họp nhóm, thiết kế', '2026-10-05', '2026-10-31'],
    ['Báo cáo quý 3, 05/10', 'Báo cáo quý 3', '2026-10-05', '2026-10-31'],
    ['2026', '2026', '2026-10-01', '2026-10-31'],
    ['2026, 05/10', '2026', '2026-10-05', '2026-10-31'],
    ['Tỷ lệ 3/4 người dùng', 'Tỷ lệ 3/4 người dùng', '2026-10-01', '2026-10-31'],
  ])('%j', (text, name, start, end) => {
    expect(dates(text)).toEqual([name, start, end, null]);
  });

  it('không ghi năm là năm nay, kể cả khi mục cha ở năm khác', () => {
    const row = parseBulk('A, 05/01', { type: 'epic', parent: { start: '2025-01-01', end: '2025-02-01' }, today }).rows[0];
    expect(row.start).toBe('2026-01-05');
  });

  it.each([
    ['A, 31/02', '31/02'],
    ['A, 1/13', '1/13'],
    ['A, 1/10/202', '1/10/202'],
    ['A, 1/10-2026', '1/10-2026'],
    ['A, 15/10, 05/10', 'trước ngày bắt đầu'],
    ['A, 05/10, 07/10, 5', 'không khớp'],
    ['A, 0', '1 đến 3650'],
    ['A, 3651', '1 đến 3650'],
    ['A, 3, 05/10', 'đứng cuối'],
    ['A, 1/10, 2/10, 3/10', 'hai ngày'],
    [', 05/10', 'tiêu đề'],
    [`${'a'.repeat(201)}`, '200'],
  ])('%j báo lỗi', (text, message) => {
    expect(one(text).error).toContain(message);
  });

  it('dòng cấp dưới lấy ngày của dòng cha', () => {
    const { rows } = parse('A, 05/10, 10/10\n-B\n-C, 3\n--D, 07/10');
    expect(rows.map((r) => [r.start, r.end])).toEqual([
      ['2026-10-05', '2026-10-10'],
      ['2026-10-05', '2026-10-10'],
      ['2026-10-05', '2026-10-07'],
      ['2026-10-07', '2026-10-07'],
    ]);
  });
});

describe('ngày của mục có cấp dưới', () => {
  it('tính theo cấp dưới, chỉ ghi chú khi khác ngày đã ghi', () => {
    const { rows } = parse('A, 05/10, 06/10\n-B, 10/10, 12/10\n--C, 20/10, 21/10\nD\n-E');
    expect(rows[0].rolled).toEqual({ start: '2026-10-20', end: '2026-10-21' });
    expect(rows[1].rolled).toEqual({ start: '2026-10-20', end: '2026-10-21' });
    expect(rows[2].rolled).toBeNull();
    expect(rows[3].rolled).toBeNull();
  });
});

describe('giới hạn', () => {
  it('tối đa 50 dòng', () => {
    const text = (n: number) => Array.from({ length: n }, (_, i) => `Việc ${i}`).join('\n');
    expect(parse(text(MAX_BULK_LINES)).problem).toBeNull();
    expect(parse(text(MAX_BULK_LINES + 1)).problem).toContain('50');
  });

  it('không có dòng nào thì không có gì để tạo', () => {
    expect(parse('  \n ')).toEqual({ rows: [], problem: null });
  });
});

describe('thông báo lỗi cấp', () => {
  it('nói rõ số dấu tối đa', () => {
    expect(parse('A\n-B\n--C', 'task').rows[2].error).toContain('tối đa 1 dấu -');
    expect(parse('A\n-B\n--C\n---D').rows[3].error).toContain('tối đa 2 dấu -');
  });
});

describe('dán từ bảng tính', () => {
  it('dòng có Tab giữa các phần thì báo lỗi, không nhét vào tiêu đề', () => {
    expect(one('Việc A\t05/10\t10/10').error).toContain('Tab');
  });

  it('Tab ở đầu dòng hoặc sau dấu - vẫn được', () => {
    const { rows } = parse('\tA\n-\tB\t');
    expect(rows.map((r) => [r.name, r.error])).toEqual([
      ['A', null],
      ['B', null],
    ]);
  });
});
