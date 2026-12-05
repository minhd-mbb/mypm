import { cleanup, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { addDays, todayIso } from '../../../shared/lib/dates';
import { resetStore, type FakeApi } from '../../../test/api';
import { task } from '../../../test/recurring';
import type { RecurringTask } from '../domain/recurrence';
import { useRecurring } from '../store/recurring';
import { RecurringWeek } from './RecurringWeek';

const TODAY = todayIso();
const day = (offset: number) => addDays(TODAY, offset);
let api: FakeApi;
const onOpen = vi.fn();
const onAdd = vi.fn();

const daily = (id: string, patch: Partial<RecurringTask> = {}): RecurringTask =>
  task({ id, name: `Việc ${id}`, abbr: id.toUpperCase().slice(0, 4), start: day(-10), rule: { ...task().rule, unit: 'day' }, ...patch });
const seed = (...tasks: RecurringTask[]) => {
  api.recurring = Object.fromEntries(tasks.map((t) => [t.id, t]));
};
const show = (scopeId: string | null = null) => render(<RecurringWeek scopeId={scopeId} onOpen={onOpen} onAdd={onAdd} />);
const dayHeaders = () => screen.getAllByRole('columnheader').filter((th) => th.hasAttribute('data-day'));
const rowOf = (name: string) => screen.getByRole('rowheader', { name: new RegExp(name) }).closest('tr')!;

beforeEach(() => {
  api = resetStore();
  useRecurring.setState({ tasks: {}, marks: {}, range: null, loadError: false });
  onOpen.mockReset();
  onAdd.mockReset();
});

describe('RecurringWeek: tải lỗi', () => {
  it('chưa tải được thì badge quá khứ trung tính (không báo bỏ lỡ) và không hiện "Chưa có công việc"', async () => {
    api.failReads = true;
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    useRecurring.setState({ tasks: { a: daily('a') } });
    show();
    await waitFor(() => expect(useRecurring.getState().loadError).toBe(true));
    const past = within(rowOf('Việc a')).getAllByRole('cell')[1];
    expect(within(past).getByRole('button')).toHaveAccessibleName(/chưa tải trạng thái$/);
    cleanup();
    useRecurring.setState({ tasks: {} });
    show();
    expect(screen.queryByText('Chưa có công việc lặp lại')).toBeNull();
  });

  it('chưa tải xong lần đầu cũng chưa vội báo "Chưa có công việc"', () => {
    show();
    expect(screen.queryByText('Chưa có công việc lặp lại')).toBeNull();
  });

  it('tải xong mà thật sự chưa có việc thì báo', async () => {
    show();
    expect(await screen.findByText('Chưa có công việc lặp lại')).toBeInTheDocument();
  });
});

describe('RecurringWeek: khung ngày', () => {
  it('15 cột từ T-4 đến T+10, tải việc và dấu theo đúng khoảng đó', async () => {
    seed(daily('a'));
    show();
    await screen.findByRole('rowheader', { name: /Việc a/ });
    expect(dayHeaders().map((th) => th.getAttribute('data-day'))).toEqual(Array.from({ length: 15 }, (_, i) => day(i - 4)));
    await waitFor(() => expect(useRecurring.getState().range).toEqual({ from: day(-4), to: day(10) }));
  });

  it('ngày quá khứ nền bg-page, hôm nay có viền và đánh dấu, ngày sau không có nền riêng', async () => {
    seed(daily('a'));
    show();
    await screen.findByRole('rowheader', { name: /Việc a/ });
    const cellOf = (offset: number) => within(rowOf('Việc a')).getAllByRole('cell')[offset + 4];
    for (const offset of [-4, -3, -1]) {
      expect(dayHeaders()[offset + 4]).toHaveClass('bg-page');
      expect(cellOf(offset)).toHaveClass('bg-page');
    }
    expect(dayHeaders()[4]).toHaveAttribute('data-today', 'true');
    expect(dayHeaders()[4]).not.toHaveClass('bg-page');
    expect(cellOf(0)).toHaveClass('border-x-primary');
    for (const offset of [1, 10]) {
      expect(dayHeaders()[offset + 4]).not.toHaveClass('bg-page');
      expect(cellOf(offset)).not.toHaveClass('bg-page');
    }
  });

  it('tiêu đề ngày có thứ và dd/MM', async () => {
    seed(daily('a'));
    show();
    await screen.findByRole('rowheader', { name: /Việc a/ });
    const [first] = dayHeaders();
    const [dd, mm] = [day(-4).slice(8), day(-4).slice(5, 7)];
    expect(first).toHaveTextContent(`${dd}/${mm}`);
    expect(first.textContent).toMatch(/^(CN|T[2-7])/);
  });
});

describe('RecurringWeek: các hàng', () => {
  it('mỗi việc một hàng, có tên và viết tắt, sắp theo tên', async () => {
    seed(daily('b'), daily('a'));
    show();
    await screen.findByRole('rowheader', { name: /Việc a/ });
    const names = screen.getAllByRole('rowheader').map((th) => th.textContent);
    expect(names[0]).toContain('Việc a');
    expect(names[1]).toContain('Việc b');
    expect(rowOf('Việc a')).toHaveTextContent('A');
  });

  it('badge nằm đúng ngày xuất hiện với đúng trạng thái', async () => {
    seed(daily('a', { start: day(-2), rule: { ...task().rule, unit: 'day', every: 2 } }));
    api.recurringMarks.push(`a@${day(-2)}`);
    show();
    await screen.findByRole('rowheader', { name: /Việc a/ });
    const cells = within(rowOf('Việc a')).getAllByRole('cell');
    const badges = cells.map((cell) => within(cell).queryByRole('button')?.getAttribute('aria-label') ?? null);
    // Mỗi 2 ngày từ T-2: T-2 (đã làm), T, T+2, … T+10.
    const occurring = [-2, 0, 2, 4, 6, 8, 10].map((offset) => offset + 4);
    expect(badges.flatMap((label, i) => (label ? [i] : []))).toEqual(occurring);
    expect(badges[2]).toMatch(/đã làm$/);
    expect(badges[4]).toMatch(/hôm nay, chưa làm$/);
    expect(badges[6]).toMatch(/chưa đến ngày$/);
  });

  it('bấm badge mở đúng việc và ngày; bấm tên mở việc không kèm ngày', async () => {
    seed(daily('a'));
    show();
    await screen.findByRole('rowheader', { name: /Việc a/ });
    const cell = within(rowOf('Việc a')).getAllByRole('cell')[4];
    await userEvent.click(within(cell).getByRole('button'));
    expect(onOpen).toHaveBeenLastCalledWith('a', TODAY);
    await userEvent.click(within(screen.getByRole('rowheader', { name: /Việc a/ })).getByRole('button'));
    expect(onOpen).toHaveBeenLastCalledWith('a', null);
  });

  it('việc Done không còn lần nào trong khung thì ẩn; còn lần quá khứ thì hiện', async () => {
    seed(
      daily('on'),
      daily('old', { status: 'done', start: day(-30), end: day(-20) }),
      daily('recent', { status: 'done', start: day(-30), end: null }),
      daily('stop', { status: 'cancelled', start: day(-30), end: day(-10) }),
    );
    show();
    await screen.findByRole('rowheader', { name: /Việc on/ });
    expect(screen.queryByRole('rowheader', { name: /Việc old/ })).toBeNull();
    expect(screen.queryByRole('rowheader', { name: /Việc stop/ })).toBeNull();
    expect(screen.getByRole('rowheader', { name: /Việc recent/ })).toBeInTheDocument();
  });

  it('việc Hold vẫn có hàng; chỉ còn các lần đến hôm nay', async () => {
    seed(daily('hold', { status: 'pending' }));
    show();
    const row = await screen.findByRole('rowheader', { name: /Việc hold/ }).then((th) => th.closest('tr')!);
    const cells = within(row).getAllByRole('cell');
    expect(within(cells[4]).queryByRole('button')).not.toBeNull();
    expect(within(cells[5]).queryByRole('button')).toBeNull();
  });

  it('chưa có việc nào thì hiện trạng thái rỗng kèm gợi ý', async () => {
    show();
    expect(await screen.findByText('Chưa có công việc lặp lại')).toBeInTheDocument();
    expect(screen.getByText(/để tạo việc lặp lại đầu tiên/)).toBeInTheDocument();
  });
});

describe('RecurringWeek: nút', () => {
  it('Thêm Công việc gọi onAdd', async () => {
    show();
    await userEvent.click(screen.getByRole('button', { name: 'Thêm Công việc' }));
    expect(onAdd).toHaveBeenCalledOnce();
  });

  it('Hôm nay cuộn cột hôm nay vào khung nhìn', async () => {
    seed(daily('a'));
    const scroll = vi.fn();
    Element.prototype.scrollIntoView = scroll;
    show();
    await screen.findByRole('rowheader', { name: /Việc a/ });
    await userEvent.click(screen.getByRole('button', { name: 'Hôm nay' }));
    expect(scroll).toHaveBeenCalled();
    expect((scroll.mock.contexts.at(-1) as HTMLElement).getAttribute('data-day')).toBe(TODAY);
  });
});

describe('RecurringWeek: theo mục đang chọn', () => {
  const seedScoped = () =>
    seed(daily('khong-gian', { itemId: 's1' }), daily('du-an', { itemId: 's1-p1' }), daily('noi-khac', { itemId: 's2' }));
  const names = () => screen.getAllByRole('rowheader').map((th) => th.textContent);

  it.each([
    ['MyPM', null, ['khong-gian', 'noi-khac']],
    ['Space', 's1', ['khong-gian']],
    ['Project', 's1-p1', ['du-an', 'khong-gian']],
  ])('đang chọn %s', async (_, scope, shown) => {
    seedScoped();
    show(scope);
    await waitFor(() => expect(screen.getAllByRole('rowheader')).toHaveLength(shown.length));
    for (const id of shown) expect(names().join()).toContain(`Việc ${id}`);
  });

  it('không có việc nào ở mục đang chọn thì hiện trạng thái rỗng', async () => {
    seed(daily('du-an', { itemId: 's1-p1' }));
    show('s2');
    expect(await screen.findByText('Chưa có công việc lặp lại')).toBeInTheDocument();
  });
});
