import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { addDays, formatDate, todayIso } from '../../../shared/lib/dates';
import { task } from '../../../test/recurring';
import { OccurrenceBadge, OccurrenceLegend } from './OccurrenceBadge';

const TODAY = todayIso();
const show = (date: string, marked = false, onOpen = vi.fn(), known = true) => {
  render(<OccurrenceBadge task={task({ name: 'Báo cáo tuần', abbr: 'BCT' })} date={date} marked={marked} known={known} onOpen={onOpen} />);
  return onOpen;
};

describe('OccurrenceLegend', () => {
  it('bốn tình trạng của một lần xuất hiện, dùng đúng màu và icon của badge, không có nút bấm', () => {
    render(<OccurrenceLegend />);
    const list = screen.getByRole('list', { name: 'Chú giải lần xuất hiện' });
    const items = within(list).getAllByRole('listitem');
    expect(items.map((li) => li.textContent)).toEqual(['Đã làm', 'Bỏ lỡ', 'Hôm nay', 'Chưa đến ngày']);
    expect(items.map((li) => li.className.match(/status-[a-z_]+/)![0])).toEqual([
      'status-done',
      'status-cancelled',
      'status-in_progress',
      'status-todo',
    ]);
    expect(items[0].querySelector('[data-icon=\"circle-check\"]')).not.toBeNull();
    expect(items[1].querySelector('[data-icon=\"circle-alert\"]')).not.toBeNull();
    expect(within(list).queryByRole('button')).toBeNull();
  });
});

describe('OccurrenceBadge', () => {
  it('hiện chữ viết tắt; bấm gọi onOpen với đúng việc và ngày', async () => {
    const date = addDays(TODAY, 3);
    const onOpen = show(date);
    expect(screen.getByText('BCT')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button'));
    expect(onOpen).toHaveBeenCalledExactlyOnceWith('n-viec1', date);
  });

  it.each([
    ['đã làm', addDays(TODAY, -2), true, 'status-done', '[data-icon=\"circle-check\"]'],
    ['bỏ lỡ', addDays(TODAY, -2), false, 'status-cancelled', '[data-icon=\"circle-alert\"]'],
    ['hôm nay, chưa làm', TODAY, false, 'status-in_progress', null],
    ['chưa đến ngày', addDays(TODAY, 2), false, 'status-todo', null],
  ])('trạng thái %s: màu, icon và tên đọc', (label, date, marked, color, icon) => {
    show(date, marked);
    const badge = screen.getByRole('button', { name: `Báo cáo tuần, ${formatDate(date)}: ${label}` });
    expect(badge).toHaveClass(color);
    if (icon) expect(badge.querySelector(icon)).not.toBeNull();
    else expect(badge.querySelector('svg')).toBeNull();
  });

  it('chưa tải được dấu của ngày quá khứ hoặc hôm nay: trung tính, không báo bỏ lỡ', () => {
    for (const date of [addDays(TODAY, -2), TODAY]) {
      cleanup();
      show(date, false, vi.fn(), false);
      const badge = screen.getByRole('button', { name: `Báo cáo tuần, ${formatDate(date)}: chưa tải trạng thái` });
      expect(badge).toHaveClass('status-todo');
      expect(badge.querySelector('svg')).toBeNull();
    }
  });

  it('ngày tương lai không phụ thuộc việc đã tải dấu hay chưa', () => {
    show(addDays(TODAY, 2), false, vi.fn(), false);
    expect(screen.getByRole('button', { name: /chưa đến ngày$/ })).toBeInTheDocument();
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
