import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useMemo } from 'react';
import { MemoryRouter } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { resetStore, type FakeApi } from '../../../test/api';
import { buildTree } from '../domain/tree';
import { useCheckins } from '../store/checkins';
import { useData } from '../store/data';
import { useProjectsUi } from '../store/ui';
import { ListView } from './ListView';

const EPIC = 's1-p1-e1';
const T1 = `${EPIC}-t1`;
const T2 = `${EPIC}-t2`;
const LEAF = `${T1}-u1`;

function View() {
  const items = useData((s) => s.items);
  const tree = useMemo(() => buildTree(items), [items]);
  return <ListView tree={tree} />;
}
const show = (scope: string) =>
  render(
    <MemoryRouter initialEntries={[`/projects/list?scope=${scope}`]}>
      <View />
    </MemoryRouter>,
  );
const name = (id: string) => useData.getState().items[id].name;
const row = (id: string) => screen.getByRole('button', { name: name(id) }).closest('tr')!;
const heads = () => screen.getAllByRole('columnheader').map((th) => th.textContent);
const checkInButton = (id: string) => within(row(id)).getByRole('button', { name: new RegExp(`^Check-in ${name(id)}`) });
let api: FakeApi;

beforeEach(() => {
  api = resetStore();
  useCheckins.setState({ counts: {} });
  useProjectsUi.setState({ expanded: {}, focus: {} });
});

describe('Danh sách: cột Check-In', () => {
  it('đứng ngay sau cột Chuyển', () => {
    show(EPIC);
    const list = heads();
    expect(list[list.indexOf('Chuyển') + 1]).toBe('Check-In');
  });

  it('chưa check-in hôm nay: icon Check, tên đọc không có số lần', async () => {
    show(T1);
    await waitFor(() => expect(api.checkinTodayReads).toBeGreaterThan(0));
    const button = checkInButton(LEAF);
    expect(button).toHaveAccessibleName(`Check-in ${name(LEAF)}`);
    expect(button).toHaveAttribute('aria-haspopup', 'dialog');
    expect(button.querySelector('[data-icon=\"check\"]')).not.toBeNull();
    expect(button.querySelector('[data-icon=\"circle-check-big\"]')).toBeNull();
  });

  // jsdom không chạy CSS nên kiểm các lớp quyết định lúc nào thấy nút.
  it('chưa check-in thì ẩn, hiện khi trỏ vào dòng, khi focus, khi đang mở popup; cảm ứng luôn hiện', () => {
    show(T1);
    const button = checkInButton(LEAF);
    expect(button).toHaveClass(
      'opacity-0',
      'group-hover:opacity-100',
      'focus-visible:opacity-100',
      'aria-expanded:opacity-100',
      'pointer-coarse:opacity-100',
    );
    expect(button.closest('tr')).toHaveClass('group');
  });

  it('đã check-in hôm nay: icon khác hình, tên đọc và tooltip nêu số lần', async () => {
    api.checkins.push(
      { id: 1, itemId: LEAF, at: new Date().toISOString(), note: '' },
      { id: 2, itemId: LEAF, at: new Date().toISOString(), note: '' },
    );
    show(T1);
    const button = await within(row(LEAF)).findByRole('button', { name: `Check-in ${name(LEAF)}: hôm nay đã check-in 2 lần` });
    expect(button.querySelector('[data-icon=\"circle-check-big\"]')).not.toBeNull();
    expect(button.querySelector('[data-icon=\"circle-check\"]')).toBeNull();
    expect(button).not.toHaveClass('opacity-0');
    await userEvent.hover(button);
    expect((await screen.findAllByText('Hôm nay đã check-in 2 lần')).length).toBeGreaterThan(0);
  });

  it('mỗi mục tự có số lần: mục cha không cộng dồn từ mục con', async () => {
    api.checkins.push({ id: 1, itemId: LEAF, at: new Date().toISOString(), note: '' });
    show(T1);
    await within(row(LEAF)).findByRole('button', { name: /hôm nay đã check-in 1 lần/ });
    expect(within(row(T1)).getByRole('button', { name: `Check-in ${name(T1)}` })).toBeInTheDocument();
  });

  it('tải số lần lỗi thì vẫn hiện dạng chưa check, không chặn bảng', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    api.failReads = true;
    api.checkins.push({ id: 1, itemId: LEAF, at: new Date().toISOString(), note: '' });
    show(T1);
    // failReads cũng làm hỏng GET /api/items của store đã nạp sẵn, nên chỉ kiểm bảng còn đó.
    expect(checkInButton(LEAF)).toHaveAccessibleName(`Check-in ${name(LEAF)}`);
  });

  it('dòng ngoài nhóm đang khoanh để trống ô Check-In như các cột cùng nhóm', async () => {
    show(EPIC);
    await userEvent.click(within(row(T1)).getByRole('button', { name: 'Khoanh nhánh' }));
    expect(within(row(T1)).getByRole('button', { name: new RegExp(`^Check-in ${name(T1)}`) })).toBeInTheDocument();
    expect(within(row(T2)).queryByRole('button', { name: /^Check-in/ })).not.toBeInTheDocument();
  });

  it('mọi cấp, mọi trạng thái đều có nút', () => {
    useData.getState().update(LEAF, { status: 'done' });
    show(EPIC);
    expect(within(row(EPIC)).getByRole('button', { name: new RegExp(`^Check-in ${name(EPIC)}`) })).toBeInTheDocument();
    expect(within(row(T1)).getByRole('button', { name: new RegExp(`^Check-in ${name(T1)}`) })).toBeInTheDocument();
  });
});

describe('Danh sách: bấm nút check-in', () => {
  it('mở popup của đúng mục; check-in xong icon ở Danh sách đổi sang đã check', async () => {
    show(T1);
    await userEvent.click(checkInButton(LEAF));
    const popup = await screen.findByRole('dialog', { name: `Check-in ${name(LEAF)}` });
    await userEvent.type(within(popup).getByRole('textbox', { name: 'Ghi chú check-in' }), 'Làm xong{Enter}');
    const done = await within(row(LEAF)).findByRole('button', { name: `Check-in ${name(LEAF)}: hôm nay đã check-in 1 lần` });
    expect(done.querySelector('[data-icon=\"circle-check-big\"]')).not.toBeNull();
    expect(api.checkins.map((r) => [r.itemId, r.note])).toEqual([[LEAF, 'Làm xong']]);
    // Mục khác chưa check-in.
    expect(within(row(T1)).getByRole('button', { name: `Check-in ${name(T1)}` })).toBeInTheDocument();
  });
});

describe('Danh sách: panel lịch sử check-in', () => {
  const openHistory = async () => {
    await userEvent.click(checkInButton(LEAF));
    const popup = await screen.findByRole('dialog', { name: `Check-in ${name(LEAF)}` });
    await userEvent.click(within(popup).getByRole('button', { name: 'Xem lịch sử check-in' }));
  };

  it('nút lịch sử ở popup đóng popup và mở panel của đúng mục', async () => {
    api.checkins.push({ id: 1, itemId: LEAF, at: new Date().toISOString(), note: 'Đã làm' });
    show(T1);
    await openHistory();
    const panel = await screen.findByRole('dialog', { name: `Check-in: ${name(LEAF)}` });
    expect(await within(panel).findByText('Đã làm')).toBeInTheDocument();
    expect(screen.queryByRole('dialog', { name: `Check-in ${name(LEAF)}` })).toBeNull();
  });

  it('đóng panel bằng Esc', async () => {
    show(T1);
    await openHistory();
    await screen.findByRole('dialog', { name: `Check-in: ${name(LEAF)}` });
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByRole('dialog', { name: `Check-in: ${name(LEAF)}` })).toBeNull());
  });

  it('xóa dòng hôm nay trong panel thì icon ở Danh sách về chưa check', async () => {
    api.checkins.push({ id: 1, itemId: LEAF, at: new Date().toISOString(), note: '' });
    show(T1);
    const leafRow = row(LEAF);
    await within(leafRow).findByRole('button', { name: /hôm nay đã check-in 1 lần/ });
    await openHistory();
    const panel = await screen.findByRole('dialog', { name: `Check-in: ${name(LEAF)}` });
    await userEvent.click(await within(panel).findByRole('button', { name: /^Xóa lần check-in/ }));
    // Panel là hộp thoại modal nên phần còn lại của trang bị ẩn với trình đọc màn hình.
    await waitFor(() =>
      expect(within(leafRow).getByRole('button', { name: `Check-in ${name(LEAF)}`, hidden: true })).toBeInTheDocument(),
    );
  });

  it('mục bị xóa trong lúc panel mở thì panel đóng', async () => {
    show(T1);
    await openHistory();
    await screen.findByRole('dialog', { name: `Check-in: ${name(LEAF)}` });
    act(() => useData.getState().remove(LEAF));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  });
});
