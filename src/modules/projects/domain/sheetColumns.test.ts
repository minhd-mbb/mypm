import { describe, expect, it } from 'vitest';
import { DEFAULT_WIDTHS, isWidths, resizeColumns } from './sheetColumns';

const sum = (list: readonly number[]) => list.reduce((a, b) => a + b, 0);

describe('độ rộng cột bảng Excel (phần trăm)', () => {
  it('mặc định cộng lại đủ 100', () => {
    expect(sum(DEFAULT_WIDTHS)).toBeCloseTo(100);
  });

  it('kéo mép cột: cột bên phải bù lại, không cột nào dưới mức tối thiểu', () => {
    const wider = resizeColumns(DEFAULT_WIDTHS, 2, 3);
    expect(wider[2]).toBeCloseTo(DEFAULT_WIDTHS[2] + 3);
    expect(wider[3]).toBeCloseTo(DEFAULT_WIDTHS[3] - 3);
    expect(sum(wider)).toBeCloseTo(100);
    expect(resizeColumns(DEFAULT_WIDTHS, 2, 90)[3]).toBeCloseTo(3);
    expect(resizeColumns(DEFAULT_WIDTHS, 2, -90)[2]).toBeCloseTo(3);
  });

  it('chỉ nhận giá trị đã nhớ đúng dạng', () => {
    expect(isWidths([...DEFAULT_WIDTHS])).toBe(true);
    expect(isWidths([50, 50])).toBe(false);
    expect(isWidths(DEFAULT_WIDTHS.map(() => -1))).toBe(false);
    expect(isWidths('x')).toBe(false);
  });
});

it('mặc định cột Công việc rộng ít nhất gấp đôi cột Mô tả', () => {
  expect(DEFAULT_WIDTHS[2]).toBeGreaterThanOrEqual(DEFAULT_WIDTHS[4] * 2);
});
