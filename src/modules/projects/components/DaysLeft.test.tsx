import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { DaysLeft } from './DaysLeft';

// 2027-01-01 là thứ Sáu.
const TODAY = '2027-01-01';
const text = (end?: string, holidays: ReadonlySet<string> | null = new Set(), closed = false) =>
  render(<DaysLeft end={end} today={TODAY} holidays={holidays} closed={closed} />).container.textContent;

describe('DaysLeft', () => {
  it('đếm ngày làm việc còn lại, đến hạn hôm nay, và số ngày trễ', () => {
    expect(text('2027-01-05')).toBe('Còn 2 ngày');
    expect(text(TODAY)).toBe('Đến hạn hôm nay');
    expect(text('2026-12-31')).toBe('Trễ 1 ngày');
  });

  // Hôm nay thứ Sáu, hạn thứ Bảy: không còn ngày làm việc nào, ghi rõ để khỏi hiểu là đến hạn hôm nay.
  it('số 0 thì nói rõ là ngày làm việc', () => {
    expect(text('2027-01-02')).toBe('Còn 0 ngày làm việc');
  });

  it('trừ ngày lễ', () => {
    expect(text('2027-01-05', new Set(['2027-01-04']))).toBe('Còn 1 ngày');
  });

  it('không có hạn, đã đóng, hoặc chưa tải xong ngày lễ thì để trống', () => {
    expect(text()).toBe('');
    expect(text('2027-01-05', new Set(), true)).toBe('');
    expect(text('2027-01-05', null)).toBe('');
  });

  it('trễ thì tô màu nguy hiểm', () => {
    const { container } = render(<DaysLeft end="2026-12-31" today={TODAY} holidays={new Set()} closed={false} />);
    expect(container.firstElementChild).toHaveClass('text-danger');
  });
});
