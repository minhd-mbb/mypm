import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { resetStore, type FakeApi } from '../../../test/api';
import { buildTree } from '../domain/tree';
import { useCheckins } from '../store/checkins';
import { useData } from '../store/data';
import { CheckInHistory } from './CheckInHistory';

const LEAF = 's1-p1-e1-t1-u1';
let api: FakeApi;
const onClose = vi.fn();
const node = () => buildTree(useData.getState().items).byId[LEAF];
const show = () => render(<CheckInHistory node={node()} onClose={onClose} />);
const panel = () => screen.getByRole('dialog', { name: `Check-in: ${node().name}` });
const hoursAgo = (hours: number) => new Date(Date.now() - hours * 3_600_000).toISOString();
const pad = (n: number) => String(n).padStart(2, '0');
const localText = (iso: string) => {
  const d = new Date(iso);
  return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
};
const bodyRows = () => within(screen.getByRole('table')).getAllByRole('row').slice(1);

beforeEach(() => {
  api = resetStore();
  useCheckins.setState({ counts: {} });
  onClose.mockReset();
});

describe('CheckInHistory: hiển thị', () => {
  it('có tiêu đề nêu tên mục và bảng hai cột Ngày giờ, Ghi chú', async () => {
    api.checkins.push({ id: 1, itemId: LEAF, at: hoursAgo(1), note: 'a' });
    show();
    // Tên của hộp thoại (ẩn) và tiêu đề nhìn thấy cùng một chữ.
    expect((await screen.findAllByRole('heading', { name: `Check-in: ${node().name}` })).length).toBeGreaterThan(0);
    const heads = within(screen.getByRole('table')).getAllByRole('columnheader').map((th) => th.textContent);
    expect(heads.slice(0, 2)).toEqual(['Ngày giờ', 'Ghi chú']);
  });

  it('đang tải rồi hiện các dòng mới trước, giờ dạng dd/MM/yyyy HH:mm theo giờ máy', async () => {
    const older = hoursAgo(30);
    const newer = hoursAgo(1);
    api.checkins.push({ id: 1, itemId: LEAF, at: older, note: 'cũ' }, { id: 2, itemId: LEAF, at: newer, note: 'mới' });
    show();
    expect(screen.getByText('Đang tải…')).toBeInTheDocument();
    await screen.findByRole('table');
    const rows = bodyRows();
    expect(rows).toHaveLength(2);
    expect(rows[0]).toHaveTextContent(localText(newer));
    expect(rows[0]).toHaveTextContent('mới');
    expect(rows[1]).toHaveTextContent(localText(older));
    expect(rows[1]).toHaveTextContent('cũ');
  });

  it('chưa có check-in thì báo rỗng', async () => {
    show();
    expect(await screen.findByText('Chưa có lần check-in nào')).toBeInTheDocument();
    expect(screen.queryByRole('table')).toBeNull();
  });

  it('có hơn 200 dòng thì nêu 200 lần gần nhất và tổng', async () => {
    for (let id = 1; id <= 230; id++) api.checkins.push({ id, itemId: LEAF, at: hoursAgo(1), note: `dòng ${id}` });
    show();
    await screen.findByRole('table');
    expect(bodyRows()).toHaveLength(200);
    expect(screen.getByText('200 lần gần nhất / tổng 230')).toBeInTheDocument();
  });

  it('xóa một dòng khi có hơn 200: dòng thống kê nêu đúng số dòng đang hiện', async () => {
    for (let id = 1; id <= 230; id++) api.checkins.push({ id, itemId: LEAF, at: hoursAgo(id / 100), note: `dòng ${id}` });
    show();
    await screen.findByRole('table');
    await userEvent.click(within(bodyRows()[0]).getByRole('button', { name: /^Xóa lần check-in/ }));
    await waitFor(() => expect(bodyRows()).toHaveLength(199));
    expect(screen.getByText('199 lần gần nhất / tổng 229')).toBeInTheDocument();
  });

  it('không quá 200 dòng thì không có dòng thống kê', async () => {
    api.checkins.push({ id: 1, itemId: LEAF, at: hoursAgo(1), note: '' });
    show();
    await screen.findByRole('table');
    expect(screen.queryByText(/lần gần nhất/)).toBeNull();
  });

  it('tải lỗi thì báo và có nút thử lại', async () => {
    api.failReads = true;
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    api.checkins.push({ id: 1, itemId: LEAF, at: hoursAgo(1), note: 'a' });
    show();
    expect(await screen.findByRole('alert')).toHaveTextContent('Chưa tải được lịch sử');
    api.failReads = false;
    await userEvent.click(screen.getByRole('button', { name: 'Thử lại' }));
    await screen.findByRole('table');
    expect(bodyRows()).toHaveLength(1);
  });

  it('Esc và nút đóng gọi onClose', async () => {
    show();
    await screen.findByText('Chưa có lần check-in nào');
    await userEvent.keyboard('{Escape}');
    expect(onClose).toHaveBeenCalledTimes(1);
    await userEvent.click(within(panel()).getByRole('button', { name: 'Đóng' }));
    expect(onClose).toHaveBeenCalledTimes(2);
  });
});

describe('CheckInHistory: xóa dòng', () => {
  const deleteButton = (iso: string) => screen.getByRole('button', { name: `Xóa lần check-in lúc ${localText(iso)}` });

  it('gọi DELETE, dòng chỉ mất khi API đã nhận, không hỏi xác nhận', async () => {
    const at = hoursAgo(40);
    api.checkins.push({ id: 7, itemId: LEAF, at, note: 'x' }, { id: 8, itemId: LEAF, at: hoursAgo(41), note: 'y' });
    let release = () => {};
    api.checkinHold = new Promise((resolve) => (release = resolve));
    show();
    await screen.findByRole('table');
    await userEvent.click(deleteButton(at));
    await waitFor(() => expect(api.checkinDeletes).toEqual([7]));
    expect(bodyRows()).toHaveLength(2);
    release();
    await waitFor(() => expect(bodyRows()).toHaveLength(1));
    expect(bodyRows()[0]).toHaveTextContent('y');
  });

  it('lỗi thì giữ dòng và báo', async () => {
    const at = hoursAgo(40);
    api.checkins.push({ id: 7, itemId: LEAF, at, note: 'x' });
    show();
    await screen.findByRole('table');
    api.failWrites = true;
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    await userEvent.click(deleteButton(at));
    expect(await screen.findByRole('alert')).toHaveTextContent('Chưa xóa được. Thử lại.');
    expect(bodyRows()).toHaveLength(1);
    expect(api.checkins).toHaveLength(1);
  });

  it('xóa hết các dòng của hôm nay thì số lần về 0; xóa dòng cũ thì không đổi', async () => {
    const todayA = hoursAgo(0.5);
    const todayB = hoursAgo(0.4);
    const old = hoursAgo(40);
    api.checkins.push(
      { id: 1, itemId: LEAF, at: todayA, note: '' },
      { id: 2, itemId: LEAF, at: todayB, note: '' },
      { id: 3, itemId: LEAF, at: old, note: '' },
    );
    useCheckins.setState({ counts: { [LEAF]: 2 } });
    show();
    await screen.findByRole('table');
    await userEvent.click(deleteButton(old));
    await waitFor(() => expect(bodyRows()).toHaveLength(2));
    expect(useCheckins.getState().counts).toEqual({ [LEAF]: 2 });
    await userEvent.click(deleteButton(todayA));
    await waitFor(() => expect(useCheckins.getState().counts).toEqual({ [LEAF]: 1 }));
    await userEvent.click(deleteButton(todayB));
    await waitFor(() => expect(useCheckins.getState().counts).toEqual({}));
    expect(await screen.findByText('Chưa có lần check-in nào')).toBeInTheDocument();
  });
});
