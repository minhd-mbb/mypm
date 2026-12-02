import { describe, expect, it } from 'vitest';
import { formatDateTime, isoOfLocalDate, localDayStartIso } from './dates';

describe('localDayStartIso', () => {
  it('là 0 giờ của ngày đó theo giờ máy, dạng ISO UTC', () => {
    const start = new Date(localDayStartIso('2026-12-02'));
    expect([start.getFullYear(), start.getMonth(), start.getDate(), start.getHours(), start.getMinutes()]).toEqual([
      2026, 11, 2, 0, 0,
    ]);
    expect(localDayStartIso('2026-12-02')).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/);
  });

  it('hai ngày liền nhau cách nhau đúng một ngày (trừ ngày đổi giờ)', () => {
    const gap = Date.parse(localDayStartIso('2026-12-03')) - Date.parse(localDayStartIso('2026-12-02'));
    expect(gap).toBe(86_400_000);
  });
});

describe('formatDateTime', () => {
  it('dd/MM/yyyy HH:mm theo giờ máy', () => {
    const local = new Date(2026, 11, 2, 7, 5);
    expect(formatDateTime(local.toISOString())).toBe('02/12/2026 07:05');
  });
});

describe('isoOfLocalDate', () => {
  it('YYYY-MM-DD theo giờ máy, không lệch múi giờ', () => {
    expect(isoOfLocalDate(new Date(2026, 11, 2, 0, 0))).toBe('2026-12-02');
    expect(isoOfLocalDate(new Date(2026, 11, 2, 23, 59))).toBe('2026-12-02');
    expect(isoOfLocalDate(new Date(2027, 0, 5))).toBe('2027-01-05');
  });
});
