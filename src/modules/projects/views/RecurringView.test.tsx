import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { formatDate, todayIso } from '../../../shared/lib/dates';
import { resetStore, type FakeApi } from '../../../test/api';
import { task } from '../../../test/recurring';
import { NO_FILTER } from '../domain/filter';
import { useRecurring } from '../store/recurring';
import { useData } from '../store/data';
import { useProjectsUi } from '../store/ui';
import RecurringView from './RecurringView';

const TODAY = todayIso();
const MONTH_START = `${TODAY.slice(0, 8)}01`;
let api: FakeApi;

const show = (search = '') =>
  render(
    <MemoryRouter initialEntries={[`/projects/recurring${search}`]}>
      <RecurringView />
    </MemoryRouter>,
  );
/** Việc mỗi ngày từ đầu tháng: mọi ô của tháng này đều có một badge. */
const everyDay = (patch = {}) => {
  const value = task({ start: MONTH_START, rule: { ...task().rule, unit: 'day' }, ...patch });
  api.recurring = { [value.id]: value };
  return value;
};
/**
 * Các badge trên lưới tháng, tìm theo `aria-label`. FullCalendar ẩn sự kiện (visibility: hidden) cho tới khi đo được
 * kích thước; jsdom không đo nên tên truy cập của chúng rỗng và các truy vấn theo vai trò không thấy.
 */
const badgeNodes = (label: RegExp | string = /^Báo cáo tuần, \d{2}\/\d{2}\/\d{4}: /) =>
  [...document.querySelectorAll<HTMLButtonElement>('button[aria-label]')].filter((button) => {
    const text = button.getAttribute('aria-label')!;
    return typeof label === 'string' ? text === label : label.test(text);
  });
const waitForBadges = async (label?: RegExp | string) => {
  await waitFor(() => expect(badgeNodes(label).length).toBeGreaterThan(0), { timeout: 4000 });
  return badgeNodes(label);
};

beforeEach(() => {
  api = resetStore();
  useRecurring.setState({ tasks: {}, marks: {}, range: null, loadError: false });
  useProjectsUi.setState({ filter: NO_FILTER });
});

describe('Lịch tháng', () => {
  it('có lưới tháng, hàng chú giải, nút Thêm Công việc đứng cạnh Hôm nay', () => {
    show();
    expect(screen.getByRole('table')).toBeInTheDocument();
    const add = screen.getByRole('button', { name: 'Thêm Công việc' });
    const today = screen.getByRole('button', { name: 'Hôm nay' });
    expect(add.compareDocumentPosition(today) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(add.parentElement).toBe(today.parentElement);
    expect(screen.getByRole('list', { name: 'Chú giải lần xuất hiện' })).toBeInTheDocument();
  });

  it('chú giải của Lịch chỉ đọc: không có nút lọc trạng thái hay Bỏ lọc (Lịch không lọc theo bộ lọc)', () => {
    show();
    expect(screen.queryByRole('list', { name: 'Chú giải trạng thái' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Bỏ lọc' })).toBeNull();
    expect(within(screen.getByRole('list', { name: 'Chú giải lần xuất hiện' })).queryByRole('button')).toBeNull();
  });

  it('có chuyển Tháng, Tuần; mặc định là Tháng', () => {
    show();
    expect(screen.getByRole('radio', { name: 'Tháng' })).toBeChecked();
    expect(screen.getByRole('radio', { name: 'Tuần' })).not.toBeChecked();
    expect(screen.queryByRole('combobox')).toBeNull();
  });

  it('lọc không mục nào khớp cũng không phủ thông báo lên lịch', () => {
    useProjectsUi.setState({ filter: { statuses: ['done'], urgent: true } });
    show();
    expect(screen.queryByText('Không có mục nào khớp bộ lọc')).not.toBeInTheDocument();
  });

  it('chưa có việc nào thì không có badge', async () => {
    show();
    await waitFor(() => expect(api.recurringReads).toBeGreaterThan(0));
    expect(badgeNodes(/: (đã làm|bỏ lỡ|chưa đến ngày|hôm nay, chưa làm)$/)).toEqual([]);
  });

  it('hiện badge viết tắt trong ô ngày xuất hiện, kèm trạng thái đã làm', async () => {
    everyDay();
    api.recurringMarks.push(`n-viec1@${MONTH_START}`);
    show();
    const all = await waitForBadges();
    expect(all.length).toBeGreaterThanOrEqual(28);
    expect(within(all[0]).getByText('BCT')).toBeInTheDocument();
    expect(badgeNodes(`Báo cáo tuần, ${formatDate(MONTH_START)}: đã làm`)).toHaveLength(1);
  });

  it('bấm badge mở panel của việc kèm đúng ngày', async () => {
    everyDay();
    show();
    const state = MONTH_START < TODAY ? 'bỏ lỡ' : 'hôm nay, chưa làm';
    const [first] = await waitForBadges(`Báo cáo tuần, ${formatDate(MONTH_START)}: ${state}`);
    await userEvent.click(first);
    const panel = await screen.findByRole('dialog', { name: 'Chi tiết công việc lặp lại' });
    expect(within(panel).getByRole('group', { name: `Lần ngày ${formatDate(MONTH_START)}` })).toBeInTheDocument();
    expect(within(panel).getByRole('textbox', { name: 'Tên' })).toHaveValue('Báo cáo tuần');
  });

  it('Thêm Công việc mở panel trống; lưu xong thì badge hiện ngay trên lịch', async () => {
    show('?scope=s1');
    await userEvent.click(screen.getByRole('button', { name: 'Thêm Công việc' }));
    const panel = await screen.findByRole('dialog', { name: 'Thêm công việc lặp lại' });
    await userEvent.type(within(panel).getByRole('textbox', { name: 'Tên' }), 'Việc mới');
    await userEvent.type(within(panel).getByRole('textbox', { name: 'Viết tắt' }), 'VM');
    await userEvent.selectOptions(within(panel).getByRole('combobox', { name: 'Đơn vị lặp' }), 'day');
    await userEvent.click(within(panel).getByRole('button', { name: 'Save' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(await waitForBadges(`Việc mới, ${formatDate(TODAY)}: hôm nay, chưa làm`)).toHaveLength(1);
  });

  it('đổi tháng thì tải lại việc và dấu theo khoảng mới', async () => {
    everyDay();
    show();
    await waitForBadges();
    const before = useRecurring.getState().range!;
    await userEvent.click(screen.getByRole('button', { name: /tiếp|sau|next/i }));
    await waitFor(() => expect(useRecurring.getState().range!.from).not.toBe(before.from));
    expect(api.recurringReads).toBeGreaterThanOrEqual(2);
  });
});

describe('Lịch: tải lỗi', () => {
  it('báo lỗi bằng role alert kèm nút Thử lại; thử lại được thì hết báo và hiện badge', async () => {
    everyDay();
    api.failReads = true;
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    show();
    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('Chưa tải được công việc lặp lại');
    api.failReads = false;
    await userEvent.click(within(alert).getByRole('button', { name: 'Thử lại' }));
    await waitFor(() => expect(screen.queryByRole('alert')).toBeNull());
    expect((await waitForBadges()).length).toBeGreaterThan(0);
  });
});

describe('Lịch dạng Tuần', () => {
  it('chuyển sang Tuần hiện lưới ngày và bỏ lưới tháng; vẫn chỉ một nút Thêm Công việc', async () => {
    everyDay();
    show();
    await userEvent.click(screen.getByRole('radio', { name: 'Tuần' }));
    expect(await screen.findByRole('rowheader', { name: /Báo cáo tuần/ })).toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: 'Thêm Công việc' })).toHaveLength(1);
    expect(screen.getAllByRole('button', { name: 'Hôm nay' })).toHaveLength(1);
    await userEvent.click(screen.getByRole('radio', { name: 'Tháng' }));
    expect((await waitForBadges()).length).toBeGreaterThan(0);
    expect(screen.queryByRole('rowheader')).toBeNull();
  });

  it('bấm badge ở lưới tuần mở panel kèm ngày; bấm tên mở panel không kèm ngày', async () => {
    everyDay();
    show();
    await userEvent.click(screen.getByRole('radio', { name: 'Tuần' }));
    const row = (await screen.findByRole('rowheader', { name: /Báo cáo tuần/ })).closest('tr')!;
    await userEvent.click(within(within(row).getAllByRole('cell')[4]).getByRole('button'));
    let panel = await screen.findByRole('dialog', { name: 'Chi tiết công việc lặp lại' });
    expect(within(panel).getByRole('group', { name: `Lần ngày ${formatDate(TODAY)}` })).toBeInTheDocument();
    await userEvent.click(within(panel).getByRole('button', { name: 'Đóng' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    await userEvent.click(within(screen.getByRole('rowheader', { name: /Báo cáo tuần/ })).getByRole('button'));
    panel = await screen.findByRole('dialog', { name: 'Chi tiết công việc lặp lại' });
    expect(within(panel).queryByRole('group', { name: /^Lần ngày/ })).toBeNull();
  });

  it('Thêm Công việc ở dạng Tuần mở panel trống', async () => {
    show();
    await userEvent.click(screen.getByRole('radio', { name: 'Tuần' }));
    await userEvent.click(screen.getByRole('button', { name: 'Thêm Công việc' }));
    expect(await screen.findByRole('dialog', { name: 'Thêm công việc lặp lại' })).toBeInTheDocument();
  });
});

describe('Lịch theo mục đang chọn', () => {
  const two = () => {
    const shared = { start: MONTH_START, rule: { ...task().rule, unit: 'day' as const } };
    api.recurring = {
      a: task({ ...shared, id: 'a', name: 'Của Space', itemId: 's1' }),
      b: task({ ...shared, id: 'b', name: 'Của Project', itemId: 's1-p1' }),
    };
  };

  it('ở Space chỉ thấy việc của Space', async () => {
    two();
    show('?scope=s1');
    await waitForBadges(/^Của Space, /);
    expect(badgeNodes(/^Của Project, /)).toHaveLength(0);
  });

  it('ở Project thấy cả việc của Project và của Space chứa nó', async () => {
    two();
    show('?scope=s1-p1');
    await waitForBadges(/^Của Project, /);
    expect(badgeNodes(/^Của Space, /).length).toBeGreaterThan(0);
  });

  it('việc mới mặc định gán vào mục đang chọn', async () => {
    show('?scope=s1-p1');
    await userEvent.click(screen.getByRole('button', { name: 'Thêm Công việc' }));
    expect(screen.getByRole('combobox', { name: 'Gán cho' })).toHaveValue('s1-p1');
  });
});

describe('Recurring ở MyPM', () => {
  const hint = /công việc lặp lại đang gán cho Project/;
  const assigned = (...itemIds: string[]) => {
    api.recurring = Object.fromEntries(itemIds.map((itemId, i) => [`r${i}`, task({ id: `r${i}`, itemId, start: MONTH_START })]));
  };

  it('báo số việc gán Project đang không hiện', async () => {
    assigned('s1-p1', 's1-p1', 's1');
    show();
    expect(await screen.findByText(/^2 công việc lặp lại đang gán cho Project/)).toBeInTheDocument();
  });

  it('mỗi Project đang có việc ẩn có một nút đi thẳng tới đó', async () => {
    assigned('s1-p1', 's1-p1', 's1-p2');
    show();
    const first = useData.getState().items['s1-p1'].name;
    const second = useData.getState().items['s1-p2'].name;
    expect(await screen.findByRole('button', { name: `${second} (1)` })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: `${first} (2)` }));
    // Đã đổi phạm vi: việc hiện trên lưới, câu giải thích không còn.
    await waitForBadges(/./);
    expect(screen.queryByText(hint)).not.toBeInTheDocument();
  });

  it('đang chọn Project, hoặc không có việc bị ẩn: không báo', async () => {
    assigned('s1-p1');
    const { unmount } = show('?scope=s1-p1');
    await waitForBadges(/./);
    expect(screen.queryByText(hint)).not.toBeInTheDocument();
    unmount();

    useRecurring.setState({ tasks: {}, marks: {}, range: null, loadError: false });
    assigned('s1');
    show();
    await waitForBadges(/./);
    expect(screen.queryByText(hint)).not.toBeInTheDocument();
  });
});
