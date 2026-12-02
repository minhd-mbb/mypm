import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useNotice } from '../../../shared/lib/notice';
import { resetStore, type FakeApi } from '../../../test/api';
import { buildTree } from '../domain/tree';
import { useCheckins } from '../store/checkins';
import { useData } from '../store/data';
import { CheckInPopup } from './CheckInPopup';

const LEAF = 's1-p1-e1-t1-u1';
let api: FakeApi;
const node = () => buildTree(useData.getState().items).byId[LEAF];
const history = vi.fn();

const show = () =>
  render(
    <CheckInPopup node={node()} tooltip="Check-in" onHistory={history}>
      <button type="button">Mở</button>
    </CheckInPopup>,
  );
const openPopup = async () => userEvent.click(screen.getByRole('button', { name: 'Mở' }));
const dialog = () => screen.queryByRole('dialog', { name: `Check-in ${node().name}` });
const box = () => within(dialog()!).getByRole('textbox', { name: 'Ghi chú check-in' });
const button = (label: string) => within(dialog()!).getByRole('button', { name: label });
const checkIn = () => button('Check-in');

beforeEach(() => {
  api = resetStore();
  useCheckins.setState({ counts: {} });
  useNotice.setState({ notice: null });
  history.mockReset();
});

describe('CheckInPopup', () => {
  it('bấm nút mở thì hiện popup, focus ở ô ghi chú', async () => {
    show();
    expect(dialog()).toBeNull();
    await openPopup();
    expect(dialog()).toBeInTheDocument();
    expect(box()).toHaveFocus();
    expect(box()).toHaveAttribute('placeholder', 'Ghi chú…');
    expect(box()).toHaveAttribute('maxlength', '500');
  });

  it('check-in gửi ghi chú đã bỏ khoảng trắng, đóng popup, tăng số lần và báo ở thanh trạng thái', async () => {
    show();
    await openPopup();
    await userEvent.type(box(), '  Xong phần A  ');
    await userEvent.click(checkIn());
    await waitFor(() => expect(dialog()).toBeNull());
    expect(api.checkinPosts).toEqual([{ itemId: LEAF, note: 'Xong phần A' }]);
    expect(useCheckins.getState().counts).toEqual({ [LEAF]: 1 });
    expect(useNotice.getState().notice?.text).toBe(`Đã check-in “${node().name}”`);
  });

  it('không ghi chú vẫn check-in được', async () => {
    show();
    await openPopup();
    await userEvent.click(checkIn());
    await waitFor(() => expect(dialog()).toBeNull());
    expect(api.checkinPosts).toEqual([{ itemId: LEAF, note: '' }]);
  });

  it('Enter trong ô ghi chú cũng là check-in', async () => {
    show();
    await openPopup();
    await userEvent.type(box(), 'Ghi chú{Enter}');
    await waitFor(() => expect(dialog()).toBeNull());
    expect(api.checkinPosts).toEqual([{ itemId: LEAF, note: 'Ghi chú' }]);
  });

  it('đã check-in hôm nay vẫn check-in thêm được', async () => {
    useCheckins.setState({ counts: { [LEAF]: 1 } });
    show();
    await openPopup();
    await userEvent.click(checkIn());
    await waitFor(() => expect(useCheckins.getState().counts).toEqual({ [LEAF]: 2 }));
  });

  it('Esc đóng popup và bỏ chữ chưa check-in', async () => {
    show();
    await openPopup();
    await userEvent.type(box(), 'chưa gửi');
    await userEvent.keyboard('{Escape}');
    expect(dialog()).toBeNull();
    expect(api.checkinPosts).toEqual([]);
    await openPopup();
    expect(box()).toHaveValue('');
  });

  it('nút x và bấm ra ngoài cũng đóng, không gửi gì', async () => {
    show();
    await openPopup();
    await userEvent.click(button('Đóng'));
    expect(dialog()).toBeNull();
    await openPopup();
    await userEvent.click(document.body);
    await waitFor(() => expect(dialog()).toBeNull());
    expect(api.checkinPosts).toEqual([]);
  });

  it('đang gửi thì khóa nút, Enter không gửi lần hai', async () => {
    let release = () => {};
    api.checkinHold = new Promise((resolve) => (release = resolve));
    show();
    await openPopup();
    await userEvent.type(box(), 'a{Enter}');
    await waitFor(() => expect(api.checkinPosts).toHaveLength(1));
    expect(checkIn()).toBeDisabled();
    await userEvent.type(box(), '{Enter}');
    release();
    await waitFor(() => expect(dialog()).toBeNull());
    expect(api.checkinPosts).toHaveLength(1);
    expect(useCheckins.getState().counts).toEqual({ [LEAF]: 1 });
  });

  it('lỗi thì popup ở lại, giữ ghi chú, báo bằng role alert; thử lại được', async () => {
    api.failWrites = true;
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    show();
    await openPopup();
    await userEvent.type(box(), 'Ghi chú quan trọng');
    await userEvent.click(checkIn());
    expect(await within(dialog()!).findByRole('alert')).toHaveTextContent('Chưa lưu được. Thử lại.');
    expect(box()).toHaveValue('Ghi chú quan trọng');
    expect(useCheckins.getState().counts).toEqual({});
    api.failWrites = false;
    await userEvent.click(checkIn());
    await waitFor(() => expect(dialog()).toBeNull());
    expect(api.checkins.map((row) => row.note)).toEqual(['Ghi chú quan trọng']);
  });

  it('đóng popup khi đang gửi mà gửi lỗi: báo ở thanh trạng thái, không im lặng', async () => {
    let release = () => {};
    api.checkinHold = new Promise((resolve) => (release = resolve));
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    show();
    await openPopup();
    await userEvent.type(box(), 'a{Enter}');
    await waitFor(() => expect(api.checkinPosts).toHaveLength(1));
    await userEvent.click(button('Đóng'));
    expect(dialog()).toBeNull();
    api.failWrites = true;
    release();
    await waitFor(() => expect(useNotice.getState().notice?.text).toBe(`Chưa check-in được “${node().name}”: Chưa lưu được. Thử lại.`));
    expect(dialog()).toBeNull();
    expect(useCheckins.getState().counts).toEqual({});
  });

  it('API từ chối kèm lý do thì hiện đúng lý do', async () => {
    api.createError = 'Mục không còn tồn tại.';
    show();
    await openPopup();
    await userEvent.click(checkIn());
    expect(await within(dialog()!).findByRole('alert')).toHaveTextContent('Mục không còn tồn tại.');
  });

  it('nút lịch sử đóng popup và mở lịch sử của đúng mục', async () => {
    show();
    await openPopup();
    await userEvent.click(button('Xem lịch sử check-in'));
    expect(dialog()).toBeNull();
    expect(history).toHaveBeenCalledWith(LEAF);
  });
});
