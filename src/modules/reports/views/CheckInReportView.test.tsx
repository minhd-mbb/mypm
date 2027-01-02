import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, useLocation } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { todayIso } from '../../../shared/lib/dates';
import { useSession } from '../../../shared/auth/session';
import { FAKE_USER, resetStore, type FakeApi } from '../../../test/api';
// Trạng thái khóa nằm trong store của module Dự án.
import { useProjectsUi } from '../../projects/store/ui';
import CheckInReportView from './CheckInReportView';

const A = 's1-p1-e1-t1-u1';
const B = 's1-p1-e1-t1-u2';
const at = (day: string, time: string) => new Date(`${day}T${time}:00`).toISOString();
let api: FakeApi;
let nameA: string;
let nameB: string;
const TASK = 's1-p1-e1-t1';
const EPIC = 's1-p1-e1';
const inEpic = `?date=2026-12-02&scope=${EPIC}`;
let taskName: string;
let search = '';

function Probe() {
  search = useLocation().search;
  return null;
}
const show = (query = '?date=2026-12-02') =>
  render(
    <MemoryRouter initialEntries={[`/reports/checkin${query}`]}>
      <CheckInReportView />
      <Probe />
    </MemoryRouter>,
  );
const grid = () => screen.findByRole('table', { name: 'Số lần check-in theo ngày' });
const journal = () => screen.getByRole('region', { name: 'Nhật ký' });
const entries = () => within(journal()).queryAllByRole('listitem');
const click = (name: string | RegExp) => userEvent.click(screen.getByRole('button', { name }));

describe('đầu trang và hàng công cụ', () => {
  it('hai trang là tab chữ ở đầu trang; Tuần, Tháng nằm trong rãnh của thanh công cụ', async () => {
    resetStore();
    show();
    expect(within(screen.getByRole('banner')).getByRole('navigation', { name: 'Loại báo cáo' })).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: 'Tuần' }).closest('fieldset')!.parentElement).toHaveClass('ui-view-toolbar');
  });
});
const tree = () => within(screen.getAllByRole('navigation', { name: 'Phạm vi dự án' })[0]);
const pick = (id: string) => userEvent.click(tree().getByRole('button', { name: api.items[id].name }));

beforeEach(() => {
  api = resetStore();
  useProjectsUi.setState({ lock: null });
  nameA = api.items[A].name;
  nameB = api.items[B].name;
  taskName = api.items[TASK].name;
  api.checkins = [
    { id: 1, itemId: A, at: at('2026-12-01', '09:10'), note: 'xong mục 1' },
    { id: 2, itemId: A, at: at('2026-12-01', '15:30'), note: 'sửa mục 2' },
    { id: 3, itemId: B, at: at('2026-12-03', '21:00'), note: 'ôn bài' },
    { id: 4, itemId: B, at: at('2026-11-20', '08:00'), note: 'tuần khác' },
  ];
});

describe('báo cáo check-in', () => {
  it('mặc định xem tuần: nhãn kỳ, ba con số, bảng và nhật ký', async () => {
    show();
    const table = await grid();
    expect(screen.getByRole('radio', { name: 'Tuần' })).toBeChecked();
    expect(screen.getByText('30/11 – 06/12/2026')).toBeInTheDocument();
    const totals = within(screen.getByRole('list', { name: 'Tổng của kỳ' })).getAllByRole('listitem');
    expect(totals.map((node) => node.textContent)).toEqual(['3 lần check-in', '2 ngày có check-in', '2 công việc']);
    // Chọn tất cả thì chỉ tới Task: số của Subtask gom vào Task.
    expect(within(table).getByRole('button', { name: `${taskName}, 01/12: 2 lần` })).toHaveTextContent('2');
    expect(within(table).getByRole('button', { name: `${taskName}, 03/12: 1 lần` })).toBeInTheDocument();
    expect(within(table).queryByRole('button', { name: nameA })).toBeNull();
    expect(within(table).queryByRole('button', { name: `Mở rộng ${taskName}` })).toBeNull();
    expect(within(table).getByRole('row', { name: /^Tổng/ })).toHaveTextContent('Tổng02010003');
    expect(entries().map((node) => node.textContent)).toEqual([
      `21:00${nameB}ôn bài`,
      `15:30${nameA}sửa mục 2`,
      `09:10${nameA}xong mục 1`,
    ]);
    expect(within(journal()).getByRole('heading', { name: 'Thứ Ba 01/12/2026 · 2 lần' })).toBeInTheDocument();
  });

  it('chọn Epic thì thấy Subtask mở sẵn; thu gọn thì ẩn; đổi kỳ vẫn giữ trạng thái đóng và node đang chọn', async () => {
    show(inEpic);
    await grid();
    expect(screen.getByRole('button', { name: `${nameA}, 01/12: 2 lần` })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: `${nameB}, 03/12: 1 lần` })).toBeInTheDocument();
    await click(`Thu gọn ${taskName}`);
    expect(screen.queryByRole('button', { name: `${nameA}, 01/12: 2 lần` })).toBeNull();
    await click('Kỳ trước');
    expect(search).toBe(`?view=week&date=2026-11-25&scope=${EPIC}`);
    await screen.findByText('23/11 – 29/11/2026');
    await click('Kỳ sau');
    await grid();
    expect(screen.getByRole('button', { name: `Mở rộng ${taskName}` })).toBeInTheDocument();
  });

  it('cây bên trái: chọn node thì ghi URL, chỉ tính node đó, không đọc lại API và hết lọc', async () => {
    api.checkins.push({ id: 9, itemId: 's1-p2', at: at('2026-12-02', '08:00'), note: 'project khác' });
    show();
    await grid();
    expect(tree().queryByRole('button', { name: 'Thêm Space' })).toBeNull();
    await click(taskName);
    const reads = api.checkinRangeReads.length;
    await pick('s1-p1');
    expect(search).toBe('?date=2026-12-02&scope=s1-p1');
    expect(screen.getByText('3 lần check-in')).toBeInTheDocument();
    expect(entries()).toHaveLength(3);
    expect(screen.queryByRole('button', { name: 'Bỏ lọc' })).toBeNull();
    expect(within(await grid()).queryByRole('button', { name: api.items['s1-p2'].name })).toBeNull();
    expect(api.checkinRangeReads).toHaveLength(reads);
    await userEvent.click(tree().getByRole('button', { name: 'MyPM' }));
    expect(search).toBe('?date=2026-12-02');
    expect(screen.getByText('4 lần check-in')).toBeInTheDocument();
  });

  it('node không có check-in thì báo rỗng, cây vẫn chọn tiếp được', async () => {
    show('?date=2026-12-02&scope=s1-p2');
    expect(await screen.findByText('Chưa có lần check-in nào trong kỳ này')).toBeInTheDocument();
    await pick('s1-p1');
    expect(await grid()).toBeInTheDocument();
  });

  it('scope lạ trên URL thì tính tất cả', async () => {
    show('?date=2026-12-02&scope=constructor');
    await grid();
    expect(screen.getByText('3 lần check-in')).toBeInTheDocument();
  });

  it('đang lock thì báo cáo và cây chỉ từ node lock trở xuống, kể cả khi URL trỏ ra ngoài', async () => {
    api.checkins.push({ id: 9, itemId: 's1-p2', at: at('2026-12-02', '08:00'), note: 'project khác' });
    useProjectsUi.setState({ lock: 's1-p1' });
    show('?date=2026-12-02&scope=s1-p2');
    await grid();
    expect(screen.getByText('3 lần check-in')).toBeInTheDocument();
    expect(tree().queryByRole('button', { name: 'MyPM' })).toBeNull();
    expect(tree().queryByRole('button', { name: api.items['s1-p2'].name })).toBeNull();
    await userEvent.click(tree().getByRole('button', { name: `Mở lock tại node ${api.items['s1-p1'].name}` }));
    expect(screen.getByText('1 lần check-in')).toBeInTheDocument();
  });

  it('ô check-in trực tiếp có hình tròn không viền; ô chỉ cộng dồn thì không', async () => {
    show(inEpic);
    await grid();
    const direct = screen.getByRole('button', { name: `${nameA}, 01/12: 2 lần` });
    expect(direct).toHaveAttribute('data-direct', 'true');
    expect(direct).toHaveClass('rounded-full');
    expect(direct.className).not.toMatch(/(^| )border/);
    const rolled = screen.getByRole('button', { name: `${taskName}, 01/12: 2 lần` });
    expect(rolled).toHaveAttribute('data-direct', 'false');
    expect(rolled).not.toHaveClass('rounded-full', 'bg-selected');
  });

  it('lọc theo Task gồm cả check-in của Subtask', async () => {
    show();
    await grid();
    await click(taskName);
    expect(entries()).toHaveLength(3);
    expect(within(journal()).getByText(`Đang lọc: ${taskName}`)).toBeInTheDocument();
  });

  it('tên mục trong nhật ký mở chi tiết ở Dự án', async () => {
    show();
    await grid();
    expect(within(journal()).getByRole('link', { name: nameB })).toHaveAttribute('href', `/projects/list?item=${B}`);
  });

  it('không được dùng Dự án thì tên mục trong nhật ký không phải liên kết', async () => {
    useSession.setState({ user: { ...FAKE_USER, modules: ['reports'] } });
    show();
    await grid();
    expect(within(journal()).getAllByText(nameB)[0]).toBeInTheDocument();
    expect(within(journal()).queryByRole('link')).not.toBeInTheDocument();
  });

  it('bấm ô, ngày, tên công việc thì lọc nhật ký; bấm lại hoặc Bỏ lọc thì hết', async () => {
    show(inEpic);
    await grid();
    await click(`${nameA}, 01/12: 2 lần`);
    expect(entries()).toHaveLength(2);
    expect(within(journal()).getByText(`Đang lọc: ${nameA} · 01/12`)).toBeInTheDocument();
    await click(`${nameA}, 01/12: 2 lần`);
    expect(entries()).toHaveLength(3);
    await click('Lọc nhật ký theo ngày 03/12');
    expect(entries()).toHaveLength(1);
    await click(nameA);
    expect(entries()).toHaveLength(2);
    await click('Bỏ lọc');
    expect(entries()).toHaveLength(3);
    await click('Lọc nhật ký theo ngày 02/12');
    expect(within(journal()).getByText('Không có lần check-in nào khớp.')).toBeInTheDocument();
    // Ba con số vẫn của cả kỳ.
    expect(screen.getByText('3 lần check-in')).toBeInTheDocument();
  });

  it('lùi, tiến, Hôm nay và đổi sang tháng đều ghi vào URL; đổi kỳ thì hết lọc', async () => {
    show();
    await grid();
    await click(taskName);
    await click('Kỳ trước');
    expect(search).toBe('?view=week&date=2026-11-25');
    expect(await screen.findByText('23/11 – 29/11/2026')).toBeInTheDocument();
    expect(await screen.findByText('Chưa có lần check-in nào trong kỳ này')).toBeInTheDocument();
    await click('Kỳ sau');
    await grid();
    expect(screen.queryByRole('button', { name: 'Bỏ lọc' })).toBeNull();
    await userEvent.click(screen.getByRole('radio', { name: 'Tháng' }));
    expect(search).toBe('?view=month&date=2026-12-02');
    expect(await screen.findByText('Tháng 12/2026')).toBeInTheDocument();
    expect(within(await grid()).getByRole('button', { name: 'Lọc nhật ký theo ngày 31/12' })).toBeInTheDocument();
    await click('Hôm nay');
    expect(search).toBe(`?view=month&date=${todayIso()}`);
  });

  it('đọc đúng khoảng giờ máy của kỳ', async () => {
    show();
    await grid();
    const query = new URL(api.checkinRangeReads[0], 'http://localhost').searchParams;
    expect(query.get('from')).toBe(at('2026-11-30', '00:00'));
    expect(query.get('to')).toBe(at('2026-12-07', '00:00'));
  });

  it('tải lỗi thì báo kèm Thử lại', async () => {
    api.failReads = true;
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    show();
    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('Chưa tải được báo cáo');
    api.failReads = false;
    await userEvent.click(within(alert).getByRole('button', { name: 'Thử lại' }));
    expect(await grid()).toBeInTheDocument();
  });

  it('API báo đã cắt thì nói rõ', async () => {
    api.checkinRangeTruncated = true;
    show();
    await grid();
    expect(screen.getByText('Chỉ tính 1000 lần mới nhất của kỳ này.')).toBeInTheDocument();
  });

  it('tab hiện lại thì đọc lại và giữ số cũ trong lúc chờ', async () => {
    show();
    await grid();
    api.checkins.push({ id: 5, itemId: A, at: at('2026-12-02', '10:00'), note: '' });
    act(() => void document.dispatchEvent(new Event('visibilitychange')));
    expect(screen.getByRole('table')).toBeInTheDocument();
    await waitFor(() => expect(screen.getByText('4 lần check-in')).toBeInTheDocument());
  });
});
