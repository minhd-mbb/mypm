import { describe, expect, it } from 'vitest';
import {
  defaultRule,
  isRecurringTask,
  nextOccurrences,
  occurrenceState,
  occurrencesBetween,
  occursOn,
  ruleProblem,
  scheduleProblem,
  type Rule,
  type RecurringTask,
} from './recurrence';
import type { Status } from './types';

const TODAY = '2026-12-02';
const base: Rule = { unit: 'day', every: 1, monthMode: 'date', weekday: 1, nth: 1 };
const make = (rule: Partial<Rule>, start: string, end: string | null = null, status: Status = 'todo'): RecurringTask => ({
  id: 'viec-1',
  name: 'Báo cáo',
  abbr: 'BC',
  status,
  assignee: '',
  description: '',
  start,
  end,
  rule: { ...base, ...rule },
  itemId: null,
});
/** Các ngày trong khoảng mà `task` xuất hiện. */
const days = (task: RecurringTask, from: string, to: string) => occurrencesBetween(task, from, to, TODAY);

describe('ngày, tuần', () => {
  it('mỗi ngày, kể từ ngày bắt đầu', () => {
    const task = make({}, '2026-12-01');
    expect(days(task, '2026-11-29', '2026-12-04')).toEqual(['2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04']);
  });

  it('mỗi 3 ngày', () => {
    expect(days(make({ every: 3 }, '2026-12-01'), '2026-12-01', '2026-12-10')).toEqual(['2026-12-01', '2026-12-04', '2026-12-07', '2026-12-10']);
  });

  it('hàng tuần: cùng thứ với ngày bắt đầu (thứ Tư)', () => {
    expect(days(make({ unit: 'week' }, '2026-12-02'), '2026-12-01', '2026-12-17')).toEqual(['2026-12-02', '2026-12-09', '2026-12-16']);
  });

  it('mỗi 2 tuần', () => {
    expect(days(make({ unit: 'week', every: 2 }, '2026-12-02'), '2026-12-01', '2027-01-06')).toEqual([
      '2026-12-02',
      '2026-12-16',
      '2026-12-30',
    ]);
  });
});

describe('tháng, quý, năm: cùng ngày số', () => {
  it('hàng tháng: ngày 31 gặp tháng ngắn thì lấy ngày cuối tháng', () => {
    const task = make({ unit: 'month' }, '2026-01-31');
    expect(days(task, '2026-01-01', '2026-05-31')).toEqual(['2026-01-31', '2026-02-28', '2026-03-31', '2026-04-30', '2026-05-31']);
  });

  it('năm nhuận: ngày 29/2 và ngày 31 gặp tháng 2', () => {
    expect(days(make({ unit: 'month' }, '2028-01-31'), '2028-02-01', '2028-02-29')).toEqual(['2028-02-29']);
    expect(nextOccurrences(make({ unit: 'year' }, '2024-02-29'), '2025-01-01', 4, TODAY)).toEqual(['2025-02-28', '2026-02-28', '2027-02-28', '2028-02-29']);
  });

  it('mỗi 2 tháng', () => {
    expect(days(make({ unit: 'month', every: 2 }, '2026-01-15'), '2026-01-01', '2026-07-31')).toEqual(['2026-01-15', '2026-03-15', '2026-05-15', '2026-07-15']);
  });

  it('hàng quý là mỗi 3 tháng, mỗi 2 quý là mỗi 6 tháng', () => {
    expect(days(make({ unit: 'quarter' }, '2026-01-10'), '2026-01-01', '2026-12-31')).toEqual(['2026-01-10', '2026-04-10', '2026-07-10', '2026-10-10']);
    expect(nextOccurrences(make({ unit: 'quarter', every: 2 }, '2026-01-10'), '2026-01-01', 4, TODAY)).toEqual(['2026-01-10', '2026-07-10', '2027-01-10', '2027-07-10']);
  });

  it('hàng năm', () => {
    expect(nextOccurrences(make({ unit: 'year' }, '2026-03-05'), '2026-01-01', 3, TODAY)).toEqual(['2026-03-05', '2027-03-05', '2028-03-05']);
  });
});

describe('tháng, quý, năm: theo thứ', () => {
  const weekdayRule = (weekday: number, nth: number, unit: Rule['unit'] = 'month', every = 1): Partial<Rule> => ({
    unit,
    every,
    monthMode: 'weekday',
    weekday,
    nth,
  });

  it('thứ Hai đầu tiên mỗi tháng', () => {
    expect(days(make(weekdayRule(1, 1), '2026-12-01'), '2026-12-01', '2027-02-28')).toEqual(['2026-12-07', '2027-01-04', '2027-02-01']);
  });

  it('thứ Sáu cuối cùng (nth 5), kể cả tháng chỉ có bốn thứ Sáu', () => {
    // Tháng 12/2026 có bốn thứ Sáu (4, 11, 18, 25); tháng 1/2027 có năm (1, 8, 15, 22, 29).
    expect(days(make(weekdayRule(5, 5), '2026-12-01'), '2026-12-01', '2027-01-31')).toEqual(['2026-12-25', '2027-01-29']);
  });

  it('thứ Sáu thứ tư: không lẫn với thứ Sáu cuối cùng', () => {
    expect(days(make(weekdayRule(5, 4), '2026-12-01'), '2026-12-01', '2027-01-31')).toEqual(['2026-12-25', '2027-01-22']);
  });

  it('lần đầu có thể muộn hơn ngày bắt đầu', () => {
    expect(nextOccurrences(make(weekdayRule(1, 1), '2026-12-10'), '2026-12-10', 1, TODAY)).toEqual(['2027-01-04']);
  });

  it('mỗi 3 tháng theo thứ (hàng quý)', () => {
    expect(days(make(weekdayRule(1, 1, 'quarter'), '2026-12-01'), '2026-12-01', '2027-06-30')).toEqual(['2026-12-07', '2027-03-01', '2027-06-07']);
  });
});

describe('khoảng ngày và trạng thái', () => {
  it('hai đầu ngày kết thúc đều tính; ngoài khoảng thì không', () => {
    const task = make({}, '2026-12-01', '2026-12-04');
    expect(occursOn(task, '2026-11-30', TODAY)).toBe(false);
    expect(occursOn(task, '2026-12-01', TODAY)).toBe(true);
    expect(occursOn(task, '2026-12-04', TODAY)).toBe(true);
    expect(occursOn(task, '2026-12-05', TODAY)).toBe(false);
  });

  it.each(['todo', 'in_progress'] as const)('%s có cả các lần tương lai', (status) => {
    expect(occursOn(make({}, '2026-12-01', null, status), '2027-03-01', TODAY)).toBe(true);
  });

  it.each(['done', 'cancelled', 'pending'] as const)('%s chỉ còn các lần từ hôm nay trở về trước', (status) => {
    const task = make({}, '2026-12-01', null, status);
    expect(occursOn(task, '2026-12-01', TODAY)).toBe(true);
    expect(occursOn(task, TODAY, TODAY)).toBe(true);
    expect(occursOn(task, '2026-12-03', TODAY)).toBe(false);
  });

  it('ngày sai dạng thì không xuất hiện', () => {
    expect(occursOn(make({}, '2026-12-01'), 'hôm nay', TODAY)).toBe(false);
  });
});

describe('occurrencesBetween, nextOccurrences', () => {
  it('đúng thứ tự, chỉ trong khoảng', () => {
    expect(days(make({ every: 2 }, '2026-12-01'), '2026-12-03', '2026-12-10')).toEqual(['2026-12-03', '2026-12-05', '2026-12-07', '2026-12-09']);
  });

  it('sát biên năm 9999 vẫn kết thúc, không lặp vô hạn', { timeout: 3000 }, () => {
    const task = make({ unit: 'day' }, '9999-12-01');
    expect(days(task, '9999-12-29', '9999-12-31')).toEqual(['9999-12-29', '9999-12-30', '9999-12-31']);
  });

  it('khoảng dài nhất 400 ngày', () => {
    const task = make({}, '2026-01-01');
    expect(() => days(task, '2026-01-01', '2027-02-04')).not.toThrow();
    expect(() => days(task, '2026-01-01', '2027-02-05')).toThrow();
  });

  it('khoảng ngược thì rỗng', () => {
    expect(days(make({}, '2026-12-01'), '2026-12-10', '2026-12-01')).toEqual([]);
  });

  it('nextOccurrences lấy n lần đầu từ ngày nêu, gồm cả ngày đó', () => {
    expect(nextOccurrences(make({ unit: 'week' }, '2026-12-02'), '2026-12-09', 3, TODAY)).toEqual(['2026-12-09', '2026-12-16', '2026-12-23']);
  });

  it('hết khoảng thì ít hơn n; việc đã đóng không có lần tương lai', () => {
    expect(nextOccurrences(make({}, '2026-12-01', '2026-12-03'), '2026-12-02', 5, TODAY)).toEqual(['2026-12-02', '2026-12-03']);
    expect(nextOccurrences(make({}, '2026-12-01', null, 'done'), '2026-12-03', 3, TODAY)).toEqual([]);
  });
});

describe('defaultRule', () => {
  it('mỗi 1 tuần, thứ và tuần thứ mấy lấy từ ngày bắt đầu', () => {
    expect(defaultRule('2026-12-02')).toEqual({ unit: 'week', every: 1, monthMode: 'date', weekday: 3, nth: 1 });
    expect(defaultRule('2026-12-25')).toMatchObject({ weekday: 5, nth: 4 });
    // Tuần thứ năm của tháng là thứ cuối cùng.
    expect(defaultRule('2026-12-31')).toMatchObject({ weekday: 4, nth: 5 });
  });
});

describe('ruleProblem', () => {
  const ok = make({ unit: 'week' }, '2026-12-02');
  const withBad = (patch: Partial<RecurringTask>) => ruleProblem({ ...ok, ...patch });

  it('việc đúng thì không có lỗi, kể cả không có ngày kết thúc', () => {
    expect(ruleProblem(ok)).toBeNull();
    expect(ruleProblem({ ...ok, end: '2026-12-02' })).toBeNull();
  });

  it.each([
    ['tên trống', { name: '' }],
    ['tên chỉ khoảng trắng', { name: '   ' }],
    ['viết tắt trống', { abbr: '' }],
    ['viết tắt chỉ khoảng trắng', { abbr: '  ' }],
    ['viết tắt 8 ký tự', { abbr: 'ABCDEFGH' }],
    ['kết thúc trước bắt đầu', { end: '2026-12-01' }],
    ['ngày bắt đầu sai', { start: '2026-02-30' }],
  ])('%s có câu báo lỗi', (_, patch) => {
    expect(withBad(patch)).toEqual(expect.any(String));
  });

  it.each([0, 366, 1.5, -1])('every %s không hợp lệ', (every) => {
    expect(ruleProblem({ ...ok, rule: { ...ok.rule, every } })).toEqual(expect.any(String));
  });

  it('viết tắt đúng 7 ký tự được', () => {
    expect(withBad({ abbr: 'ABCDEFG' })).toBeNull();
  });
});

describe('occurrenceState', () => {
  it('đã đánh dấu thì là đã làm, kể cả ngày tương lai hay quá khứ', () => {
    expect(occurrenceState('2026-11-30', true, TODAY)).toBe('done');
    expect(occurrenceState('2026-12-02', true, TODAY)).toBe('done');
    expect(occurrenceState('2026-12-05', true, TODAY)).toBe('done');
  });

  it('chưa đánh dấu: quá khứ là bỏ lỡ, hôm nay là hôm nay, tương lai là chưa đến', () => {
    expect(occurrenceState('2026-12-01', false, TODAY)).toBe('missed');
    expect(occurrenceState('2026-12-02', false, TODAY)).toBe('today');
    expect(occurrenceState('2026-12-03', false, TODAY)).toBe('future');
  });
});

describe('isRecurringTask', () => {
  const ok = make({ unit: 'month' }, '2026-12-01', '2027-01-01');

  it('nhận việc đúng dạng, có và không có ngày kết thúc', () => {
    expect(isRecurringTask(ok)).toBe(true);
    expect(isRecurringTask({ ...ok, end: null })).toBe(true);
  });

  it.each([
    ['null', null],
    ['thiếu luật', { ...ok, rule: undefined }],
    ['mã sai dạng', { ...ok, id: 'Mã Sai' }],
    ['viết tắt rỗng', { ...ok, abbr: '' }],
    ['viết tắt 8 ký tự', { ...ok, abbr: 'ABCDEFGH' }],
    ['trạng thái lạ', { ...ok, status: 'xong' }],
    ['ngày bắt đầu sai', { ...ok, start: '2026-02-30' }],
    ['kết thúc trước bắt đầu', { ...ok, end: '2026-11-01' }],
    ['unit lạ', { ...ok, rule: { ...ok.rule, unit: 'hour' } }],
    ['every 0', { ...ok, rule: { ...ok.rule, every: 0 } }],
    ['every lẻ', { ...ok, rule: { ...ok.rule, every: 1.5 } }],
    ['monthMode lạ', { ...ok, rule: { ...ok.rule, monthMode: 'x' } }],
    ['weekday 7', { ...ok, rule: { ...ok.rule, weekday: 7 } }],
    ['nth 0', { ...ok, rule: { ...ok.rule, nth: 0 } }],
  ])('từ chối %s', (_, value) => {
    expect(isRecurringTask(value)).toBe(false);
  });
});

describe('scheduleProblem', () => {
  const ok = make({ unit: 'week' }, '2026-12-02');

  it('chỉ xét chu kỳ và ngày, không xét tên hay viết tắt', () => {
    expect(scheduleProblem({ ...ok, name: '', abbr: '' })).toBeNull();
    expect(ruleProblem({ ...ok, name: '', abbr: '' })).toEqual(expect.any(String));
  });

  it.each([
    ['every 0', { rule: { ...ok.rule, every: 0 } }],
    ['ngày bắt đầu sai', { start: '2026-02-30' }],
    ['kết thúc trước bắt đầu', { end: '2026-12-01' }],
  ])('%s có câu báo lỗi', (_, patch) => {
    expect(scheduleProblem({ ...ok, ...patch })).toEqual(expect.any(String));
  });
});
