/** Màn hình Người dùng: danh sách, ba tab lưu độc lập, cấp lại mật khẩu. */
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useSession } from '../../shared/auth/session';
import { useNotice } from '../../shared/lib/notice';
import { FloatMessages } from '../../shared/ui/FloatMessages';
import { FAKE_USER, resetStore, type FakeApi } from '../../test/api';
import SettingsModule from './SettingsModule';

let api: FakeApi;
const written: string[] = [];

beforeEach(() => {
  api = resetStore();
  api.users = [
    { id: 'u1', username: 'thu-nghiem', role: 'superadmin', active: true },
    { id: 'u2', username: 'nguoi-xem', role: 'viewer', active: false },
  ];
  written.length = 0;
  useNotice.setState({ notice: null });
  Object.defineProperty(navigator, 'clipboard', {
    configurable: true,
    value: { writeText: async (text: string) => void written.push(text) },
  });
});

function Where() {
  return <p data-testid="where">{useLocation().pathname}</p>;
}

const open = (path: string) =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/settings/*" element={<SettingsModule />} />
      </Routes>
      <Where />
      <FloatMessages />
    </MemoryRouter>,
  );
const at = (path: string) => waitFor(() => expect(screen.getByTestId('where').textContent).toBe(path));
const click = (role: 'button' | 'link', name: string | RegExp) => fireEvent.click(screen.getByRole(role, { name }));
const type = (label: string, value: string) => fireEvent.change(screen.getByLabelText(label), { target: { value } });
const writes = () => api.userCalls.filter((call) => !call.startsWith('GET'));

describe('ai thấy', () => {
  it('người không phải Superadmin không thấy mục, vào thẳng thì báo không tìm thấy', async () => {
    useSession.setState({ user: { ...FAKE_USER, role: 'admin' } });
    open('/settings/users');
    expect(screen.queryByRole('link', { name: 'Người dùng' })).not.toBeInTheDocument();
    expect(await screen.findByText('Trang không tồn tại')).toBeInTheDocument();
    expect(api.userCalls).toEqual([]);
  });
});

describe('danh sách', () => {
  it('hiện username, level, trạng thái; có nút Thêm user', async () => {
    open('/settings/users');
    const row = (await screen.findByRole('link', { name: /nguoi-xem/ })).closest('li')!;
    expect(within(row).getByText('Viewer')).toBeInTheDocument();
    expect(within(row).getByText('Inactive')).toBeInTheDocument();
    expect(screen.getAllByRole('link', { name: 'Người dùng' })[0]).toBeInTheDocument();
    click('link', 'Thêm user');
    await at('/settings/users/new');
  });

  it('không tải được thì báo lỗi và cho thử lại', async () => {
    api.failReads = true;
    open('/settings/users');
    expect(await screen.findByRole('alert')).toBeInTheDocument();
    api.failReads = false;
    click('button', 'Thử lại');
    expect(await screen.findByRole('link', { name: /nguoi-xem/ })).toBeInTheDocument();
  });
});

describe('tab Thông tin', () => {
  it('user mới mặc định Viewer, đang active; lưu xong sang tab mật khẩu', async () => {
    open('/settings/users/new');
    expect(await screen.findByLabelText('Level')).toHaveValue('viewer');
    expect(screen.getByLabelText('Đang active')).toBeChecked();
    type('Username', 'nguoi-moi');
    click('button', 'Lưu');
    await at('/settings/users/u3/password');
    expect(api.users.at(-1)).toMatchObject({ username: 'nguoi-moi', role: 'viewer', active: true });
    expect(useNotice.getState().notice?.text).toBe('Đã lưu');
  });

  it('lưu chỉ gửi nội dung của tab Thông tin', async () => {
    open('/settings/users/u2/info');
    fireEvent.change(await screen.findByLabelText('Level'), { target: { value: 'admin' } });
    click('button', 'Lưu');
    await waitFor(() => expect(writes()).toEqual(['PATCH /api/users/u2']));
    expect(api.users[1]).toMatchObject({ role: 'admin', active: false });
  });

  it('API từ chối thì hiện lý do cạnh form', async () => {
    api.userError = 'Tên đăng nhập đã được dùng.';
    open('/settings/users/u2/info');
    await screen.findByLabelText('Username');
    type('Username', 'thu-nghiem');
    click('button', 'Lưu');
    expect(await screen.findByRole('alert')).toHaveTextContent('Tên đăng nhập đã được dùng.');
  });

  it('chính mình: không đổi level, không khóa, không xóa', async () => {
    open('/settings/users/u1/info');
    expect(await screen.findByLabelText('Level')).toBeDisabled();
    expect(screen.getByLabelText('Đang active')).toBeDisabled();
    expect(screen.queryByRole('button', { name: 'Xóa user' })).not.toBeInTheDocument();
  });

  it('xóa phải xác nhận, câu hỏi nêu dữ liệu mất theo', async () => {
    open('/settings/users/u2/info');
    await screen.findByLabelText('Username');
    click('button', 'Xóa user');
    const dialog = screen.getByRole('dialog');
    expect(dialog).toHaveTextContent(/check-in, việc lặp lại, feedback/);
    expect(writes()).toEqual([]);
    fireEvent.click(within(dialog).getByRole('button', { name: 'Xóa' }));
    await at('/settings/users');
    expect(api.users).toHaveLength(1);
    expect((await screen.findAllByText('Đã xóa user nguoi-xem.'))[0]).toBeInTheDocument();
  });

  it('chuyển tab khi chưa lưu thì hỏi', async () => {
    open('/settings/users/u2/info');
    await screen.findByLabelText('Username');
    type('Username', 'dang-sua');
    click('link', 'Phân quyền');
    expect(screen.getByRole('dialog')).toHaveTextContent('chưa lưu');
    click('button', 'Ở lại');
    await at('/settings/users/u2/info');
    expect(screen.getByLabelText('Username')).toHaveValue('dang-sua');
    click('link', 'Phân quyền');
    click('button', 'Bỏ thay đổi');
    await at('/settings/users/u2/access');
    expect(writes()).toEqual([]);
  });
});

describe('tab Phân quyền', () => {
  it('cây Space → Project; lưu gửi đúng danh sách đã chọn', async () => {
    api.grants = { u2: ['s2'] };
    open('/settings/users/u2/access');
    expect(await screen.findByRole('checkbox', { name: /Space Hai/ })).toBeChecked();
    // Đã gán cả Space thì Project bên trong hiện là đã có, không chọn riêng.
    const inside = screen.getByRole('checkbox', { name: /Dự án B/ });
    expect(inside).toBeChecked();
    expect(inside).toBeDisabled();
    fireEvent.click(screen.getByRole('checkbox', { name: /Dự án A/ }));
    click('button', 'Lưu');
    await waitFor(() => expect(writes()).toEqual(['PUT /api/users/u2/grants']));
    expect([...api.grants.u2].sort()).toEqual(['p1', 's2']);
    expect(useNotice.getState().notice?.text).toBe('Đã lưu');
  });

  it('Superadmin không cần gán', async () => {
    open('/settings/users/u1/access');
    expect(await screen.findByText(/thấy toàn bộ, không cần gán/)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Lưu' })).not.toBeInTheDocument();
  });
});

describe('tab Cấp lại mật khẩu', () => {
  it('Tạo ngẫu nhiên điền 8 ký tự và chép vào clipboard, chưa lưu gì', async () => {
    open('/settings/users/u2/password');
    const input = (await screen.findByLabelText('Mật khẩu mới')) as HTMLInputElement;
    click('button', 'Tạo ngẫu nhiên');
    const made = input.value;
    expect(made).toHaveLength(8);
    expect((await screen.findAllByText('Đã chép mật khẩu vào clipboard.'))[0]).toBeInTheDocument();
    expect(written).toEqual([made]);
    expect(writes()).toEqual([]);
    click('button', 'Đổi mật khẩu');
    await waitFor(() => expect(api.userPasswords).toEqual({ u2: made }));
    await waitFor(() => expect(input).toHaveValue(''));
  });

  it('không chép được thì nói rõ', async () => {
    vi.spyOn(navigator.clipboard, 'writeText').mockRejectedValueOnce(new Error('denied'));
    open('/settings/users/u2/password');
    await screen.findByLabelText('Mật khẩu mới');
    click('button', 'Tạo ngẫu nhiên');
    expect((await screen.findAllByText('Không chép được, hãy chép tay.'))[0]).toBeInTheDocument();
  });

  it('gõ tay ngắn hơn 8 ký tự thì không gửi', async () => {
    open('/settings/users/u2/password');
    await screen.findByLabelText('Mật khẩu mới');
    type('Mật khẩu mới', '1234567');
    click('button', 'Đổi mật khẩu');
    expect(await screen.findByRole('alert')).toHaveTextContent('ít nhất 8 ký tự');
    expect(writes()).toEqual([]);
  });

  it('chính mình thì chỉ sang chức năng Đổi mật khẩu', async () => {
    open('/settings/users/u1/password');
    expect(await screen.findByText(/dùng Đổi mật khẩu ở menu tài khoản/)).toBeInTheDocument();
    expect(screen.queryByLabelText('Mật khẩu mới')).not.toBeInTheDocument();
  });
});
