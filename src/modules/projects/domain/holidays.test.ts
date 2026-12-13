import { describe, expect, it } from 'vitest';
import { workingDaysLeft } from './holidays';

// 14/12/2026 là thứ Hai.
const MON = '2026-12-14';
const none = new Set<string>();

describe('workingDaysLeft', () => {
  it('đếm ngày làm việc sau hôm nay đến hết ngày kết thúc', () => {
    expect(workingDaysLeft(MON, '2026-12-18', none)).toBe(4);
    expect(workingDaysLeft(MON, MON, none)).toBe(0);
  });

  it('bỏ thứ Bảy, Chủ nhật và ngày lễ', () => {
    expect(workingDaysLeft(MON, '2026-12-21', none)).toBe(5);
    expect(workingDaysLeft(MON, '2026-12-21', new Set(['2026-12-16']))).toBe(4);
    // Ngày lễ rơi vào cuối tuần hoặc ngoài khoảng không trừ thêm.
    expect(workingDaysLeft(MON, '2026-12-21', new Set(['2026-12-19', '2027-01-01', MON]))).toBe(5);
  });

  it('quá hạn thì âm: ngày làm việc sau ngày kết thúc đến hết hôm nay', () => {
    expect(workingDaysLeft(MON, '2026-12-09', none)).toBe(-3);
    // Kết thúc thứ Sáu, hôm nay Chủ nhật: chưa trễ ngày làm việc nào (không phải -0).
    expect(workingDaysLeft('2026-12-13', '2026-12-11', none)).toBe(0);
  });

  it('khoảng rất dài vẫn tính đúng', () => {
    expect(workingDaysLeft(MON, '2028-12-11', none)).toBe(520);
  });
});
