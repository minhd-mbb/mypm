import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, useLocation } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { addDays, todayIso } from '../../../shared/lib/dates';
import { useSession } from '../../../shared/auth/session';
import { FAKE_USER, resetStore, type FakeApi } from '../../../test/api';
// Trạng thái khóa nằm trong store của module Dự án.
import { useProjectsUi } from '../../projects/store/ui';
import type { Items } from '../../projects/domain/types';
import DueReportView from './DueReportView';

const TODAY = todayIso();
const item = (id: string, type: Items[string]['type'], parentId: string | null, name: string, extra = {}) => ({
  id,
  type,
  parentId,
  name,
  description: '',
  status: 'todo' as const,
  ...extra,
});

const ITEMS: Items = Object.fromEntries(
  [
    item('s', 'space', null, 'Space A'),
    item('p', 'project', 's', 'Dự án A'),
    item('p2', 'project', 's', 'Dự án B'),
    item('e', 'epic', 'p', 'Epic A'),
    item('e2', 'epic', 'p2', 'Epic B'),
    item('tre', 'task', 'e', 'Việc trễ', { end: addDays(TODAY, -3) }),
    item('nay', 'task', 'e', 'Việc hôm nay', { end: TODAY }),
    item('lam', 'task', 'e', 'Việc đang làm', { status: 'in_progress', progress: 40 }),
    item('khac', 'task', 'e2', 'Việc dự án B', { end: addDays(TODAY, -1) }),
  ].map((i) => [i.id, i]),
);

let api: FakeApi;
let search = '';

function Probe() {
  search = useLocation().search;
  return null;
}
const show = (query = '') =>
  render(
    <MemoryRouter initialEntries={[`/reports/due${query}`]}>
      <DueReportView />
      <Probe />
    </MemoryRouter>,
  );
const list = () => screen.getByRole('table', { name: 'Công việc' });
const names = () => within(list()).getAllByRole('link').map((link) => link.textContent);
const tile = (name: string) => screen.getByRole('button', { name });
const tree = () => within(screen.getAllByRole('navigation', { name: 'Phạm vi dự án' })[0]);

beforeEach(() => {
  api = resetStore(ITEMS);
  useProjectsUi.setState({ lock: null });
});

describe('báo cáo hạn: nhóm tiêu chí', () => {
  it('một vạch ngăn tách nhóm theo hạn với nhóm cần chú ý, thứ tự giữ nguyên', async () => {
    show();
    const group = await screen.findByRole('group', { name: 'Tiêu chí' });
    const separators = within(group).getAllByRole('separator');
    expect(separators).toHaveLength(1);
    expect(separators[0].previousElementSibling).toHaveTextContent(/^Tuần sau/);
  });
});

describe('báo cáo hạn: đầu trang, hàng lọc và bảng', () => {
  it('hai trang là tab chữ ở đầu trang', () => {
    show();
    const header = within(screen.getByRole('banner'));
    expect(header.getByRole('navigation', { name: 'Loại báo cáo' })).toBeInTheDocument();
  });

  it('số quá hạn nổi bật khi lớn hơn 0', async () => {
    show();
    expect(tile('Quá hạn 2').querySelector('[data-count]')).toHaveClass('text-danger');
    expect(tile('Hôm nay 1').querySelector('[data-count]')).not.toHaveClass('text-danger');
  });

  it('bảng có năm cột; việc chưa có hạn để trống cột Còn lại', async () => {
    show('?filter=no-end');
    expect(within(list()).getAllByRole('columnheader').map((th) => th.textContent)).toEqual([
      'Công việc',
      'Trạng thái',
      'Kết thúc',
      'Còn lại',
      '%',
    ]);
    const row = within(list()).getByRole('link', { name: 'Việc đang làm' }).closest('tr')!;
    expect(row).toHaveTextContent('Chưa có hạn');
    expect(row.querySelector('[data-left]')).toBeEmptyDOMElement();
    expect(row).toHaveTextContent('40%');
  });
});

describe('báo cáo hạn công việc', () => {
  it('mặc định mở Quá hạn: số ở từng ô, dòng có đường dẫn và liên kết Chi tiết', async () => {
    show();
    expect(tile('Quá hạn 2')).toHaveAttribute('aria-pressed', 'true');
    expect(tile('Hôm nay 1')).toHaveAttribute('aria-pressed', 'false');
    expect(await screen.findByRole('button', { name: 'Lâu không check-in 1' })).toBeInTheDocument();
    expect(names()).toEqual(['Việc trễ', 'Việc dự án B']);
    expect(within(list()).getByRole('link', { name: 'Việc trễ' })).toHaveAttribute('href', '/projects/list?item=tre');
    expect(list()).toHaveTextContent('Space A / Dự án A / Epic A');
    await waitFor(() => expect(list()).toHaveTextContent(/Trễ \d+ ngày/));
  });

  it('không được dùng Dự án thì tên mục là chữ, không phải liên kết', async () => {
    useSession.setState({ user: { ...FAKE_USER, role: 'viewer', modules: ['reports'] } });
    show();
    expect(await within(list()).findByText('Việc trễ')).toBeInTheDocument();
    expect(within(list()).queryByRole('link')).not.toBeInTheDocument();
  });

  it('chọn ô thì ghi URL và lọc theo ô đó', async () => {
    show();
    await userEvent.click(tile('Hôm nay 1'));
    expect(search).toBe('?filter=today');
    expect(names()).toEqual(['Việc hôm nay']);
    await waitFor(() => expect(list()).toHaveTextContent('Đến hạn hôm nay'));
  });

  it('chọn node trên cây thì chỉ tính node đó và giữ ô đang chọn', async () => {
    show('?filter=overdue');
    await userEvent.click(tree().getByRole('button', { name: 'Dự án B' }));
    expect(search).toBe('?filter=overdue&scope=p2');
    expect(tile('Quá hạn 1')).toBeInTheDocument();
    expect(names()).toEqual(['Việc dự án B']);
  });

  it('đang khóa thì không lọt mục ngoài vùng khóa', () => {
    useProjectsUi.setState({ lock: 'p' });
    show('?scope=p2');
    expect(names()).toEqual(['Việc trễ']);
  });

  it('ô không có việc thì báo rỗng; filter lạ thì về Quá hạn', async () => {
    show('?filter=constructor');
    expect(tile('Quá hạn 2')).toHaveAttribute('aria-pressed', 'true');
    await userEvent.click(tile('Hold 0'));
    expect(screen.getByText('Không có việc nào ở mục này')).toBeInTheDocument();
  });

  it('đã check-in trong 7 ngày thì không còn ở Lâu không check-in', async () => {
    api.checkins = [{ id: 1, itemId: 'lam', at: new Date().toISOString(), note: '' }];
    show('?filter=stale');
    expect(await screen.findByRole('button', { name: 'Lâu không check-in 0' })).toBeInTheDocument();
    const query = new URL(api.checkinRangeReads[0], 'http://localhost').searchParams;
    expect(query.get('from')).toBe(new Date(`${addDays(TODAY, -6)}T00:00:00`).toISOString());
  });

  it('đọc check-in lỗi thì chỉ ô đó báo lỗi, các ô khác vẫn dùng được', async () => {
    api.failReads = true;
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    show('?filter=stale');
    expect(await screen.findByText('Chưa tải được check-in')).toBeInTheDocument();
    expect(tile('Lâu không check-in ?')).toBeInTheDocument();
    api.failReads = false;
    await userEvent.click(screen.getByRole('button', { name: 'Thử lại' }));
    expect(await screen.findByRole('button', { name: 'Lâu không check-in 1' })).toBeInTheDocument();
    await userEvent.click(tile('Quá hạn 2'));
    expect(names()).toHaveLength(2);
  });

  it('hai tab giữ node đang chọn', () => {
    show('?scope=p2');
    const tabs = within(screen.getByRole('navigation', { name: 'Loại báo cáo' }));
    expect(tabs.getByRole('link', { name: 'Hạn công việc' })).toHaveAttribute('aria-current', 'page');
    expect(tabs.getByRole('link', { name: 'Check-in' })).toHaveAttribute('href', '/reports/checkin?scope=p2');
  });
});
