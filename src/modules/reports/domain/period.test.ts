import { describe, expect, it } from 'vitest';
import { periodDays, periodLabel, readPeriod, shiftPeriod, type Period } from './period';

const TODAY = '2026-12-05'; // Thứ Bảy
const week = (anchor: string): Period => ({ view: 'week', anchor });
const month = (anchor: string): Period => ({ view: 'month', anchor });
const read = (search: string) => readPeriod(new URLSearchParams(search), TODAY);

describe('đọc kỳ từ URL', () => {
  it('mặc định là tuần chứa hôm nay', () => expect(read('')).toEqual(week(TODAY)));
  it('nhận kiểu xem và ngày hợp lệ', () => expect(read('view=month&date=2026-02-01')).toEqual(month('2026-02-01')));
  it.each(['view=year', 'date=2026-02-30', 'date=abc', 'date=2026-2-1'])('giá trị lạ "%s" thì dùng mặc định', (search) => {
    expect(read(search)).toEqual(week(TODAY));
  });
});

describe('các ngày của kỳ', () => {
  it('tuần chạy từ Thứ Hai đến Chủ nhật, kể cả khi mốc là Chủ nhật', () => {
    const days = ['2026-11-30', '2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04', '2026-12-05', '2026-12-06'];
    expect(periodDays(week(TODAY))).toEqual(days);
    expect(periodDays(week('2026-12-06'))).toEqual(days);
    expect(periodDays(week('2026-11-30'))).toEqual(days);
  });
  it('tháng đủ ngày, kể cả tháng Hai', () => {
    const days = periodDays(month('2028-02-15'));
    expect(days).toHaveLength(29);
    expect([days[0], days[28]]).toEqual(['2028-02-01', '2028-02-29']);
  });
});

describe('lùi, tiến một kỳ', () => {
  it('tuần dịch 7 ngày', () => {
    expect(shiftPeriod(week(TODAY), -1)).toEqual(week('2026-11-28'));
    expect(shiftPeriod(week(TODAY), 1)).toEqual(week('2026-12-12'));
  });
  it('tháng không bị trượt khi mốc là ngày 31, và qua được năm', () => {
    expect(shiftPeriod(month('2026-01-31'), 1)).toEqual(month('2026-02-01'));
    expect(shiftPeriod(month('2026-12-05'), 1)).toEqual(month('2027-01-01'));
    expect(shiftPeriod(month('2026-01-05'), -1)).toEqual(month('2025-12-01'));
  });
});

it('nhãn của kỳ', () => {
  expect(periodLabel(week(TODAY))).toBe('30/11 – 06/12/2026');
  expect(periodLabel(month(TODAY))).toBe('Tháng 12/2026');
});
