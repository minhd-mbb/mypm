import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { addDays, formatDate, todayIso } from '../../../shared/lib/dates';
import { task } from '../../../test/recurring';
import { OccurrenceBadge } from './OccurrenceBadge';

const TODAY = todayIso();
const show = (date: string, marked = false, onOpen = vi.fn()) => {
  render(<OccurrenceBadge task={task({ name: 'Báo cáo tuần', abbr: 'BCT' })} date={date} marked={marked} onOpen={onOpen} />);
  return onOpen;
};

describe('OccurrenceBadge', () => {
  it('hiện chữ viết tắt; bấm gọi onOpen với đúng việc và ngày', async () => {
    const date = addDays(TODAY, 3);
    const onOpen = show(date);
    expect(screen.getByText('BCT')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button'));
    expect(onOpen).toHaveBeenCalledExactlyOnceWith('n-viec1', date);
  });

  it.each([
    ['đã làm', addDays(TODAY, -2), true, 'status-done', '.lucide-circle-check'],
    ['bỏ lỡ', addDays(TODAY, -2), false, 'status-cancelled', '.lucide-circle-alert'],
    ['hôm nay, chưa làm', TODAY, false, 'status-in_progress', null],
    ['chưa đến ngày', addDays(TODAY, 2), false, 'status-todo', null],
  ])('trạng thái %s: màu, icon và tên đọc', (label, date, marked, color, icon) => {
    show(date, marked);
    const badge = screen.getByRole('button', { name: `Báo cáo tuần, ${formatDate(date)}: ${label}` });
    expect(badge).toHaveClass(color);
    if (icon) expect(badge.querySelector(icon)).not.toBeNull();
    else expect(badge.querySelector('svg')).toBeNull();
  });

  it('đã đánh dấu ở tương lai vẫn là đã làm', () => {
    show(addDays(TODAY, 4), true);
    expect(screen.getByRole('button', { name: /đã làm$/ })).toHaveClass('status-done');
  });

  it('hôm nay có viền để nổi hơn các ngày khác', () => {
    show(TODAY);
    expect(screen.getByRole('button')).toHaveClass('ring-1');
  });

  it('viết tắt dài được cắt thay vì làm vỡ ô', () => {
    show(addDays(TODAY, 1));
    expect(screen.getByText('BCT').className).toContain('truncate');
  });

  it('tooltip nêu tên đầy đủ của việc', async () => {
    show(addDays(TODAY, 1));
    await userEvent.hover(screen.getByRole('button'));
    expect((await screen.findAllByText('Báo cáo tuần')).length).toBeGreaterThan(0);
  });
});
