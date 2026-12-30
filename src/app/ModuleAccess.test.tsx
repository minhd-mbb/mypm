/** Phân quyền chức năng trên giao diện: menu, địa chỉ và trang mở đầu. Chốt chặn thật ở server. */
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useSession } from '../shared/auth/session';
import type { ModuleId } from '../shared/domain/modules';
import { FAKE_PASSWORD, FAKE_USER, resetStore, type FakeApi } from '../test/api';
import App from './App';

vi.mock('./auth/reload', () => ({ reloadToLogin: vi.fn(), reloadPage: vi.fn() }));

let api: FakeApi;
beforeEach(() => {
  api = resetStore();
});

const allow = (...modules: ModuleId[]) => {
  api.me = { ...FAKE_USER, role: 'user', modules };
  useSession.setState({ user: api.me });
};
const open = (path: string) => {
  window.history.pushState({}, '', path);
  render(<App />);
};
const menu = () => screen.getAllByRole('navigation', { name: 'Module' })[0];
const linkNames = () => within(menu()).getAllByRole('link').map((link) => link.getAttribute('aria-label'));
const at = (path: string) => waitFor(() => expect(window.location.pathname).toBe(path));

describe('chức năng bị tắt', () => {
  it('không có trên menu', async () => {
    allow('notes', 'reports');
    open('/reports');
    await at('/reports/due');
    expect(linkNames()).toEqual(['Notes', 'Báo cáo']);
  });

  it.each(['/projects/list', '/settings/data'])('gõ địa chỉ %s thì không tìm thấy', async (path) => {
    allow('notes');
    open(path);
    expect(await screen.findByText('Trang không tồn tại')).toBeInTheDocument();
    expect(screen.queryByRole('table')).not.toBeInTheDocument();
  });

  it('địa chỉ gốc mở chức năng đầu tiên được phép', async () => {
    allow('notes', 'settings');
    open('/');
    await at('/notes');
  });

  it('đăng nhập với next= trỏ vào chức năng đã tắt thì về chức năng đầu được phép', async () => {
    allow('settings');
    api.signedIn = false;
    useSession.setState({ status: 'unknown', user: null });
    open('/projects/list');
    await userEvent.type(await screen.findByRole('textbox', { name: 'Tên đăng nhập' }), FAKE_USER.username);
    await userEvent.type(screen.getByLabelText('Mật khẩu'), FAKE_PASSWORD);
    await userEvent.click(screen.getByRole('button', { name: 'Đăng nhập' }));
    await at('/settings/appearance');
  });

  it.each(['/', '/notes'])('không còn chức năng nào thì %s báo chưa được cấp', async (path) => {
    allow();
    open(path);
    expect(await screen.findByText('Chưa được cấp chức năng nào')).toBeInTheDocument();
    expect(within(menu()).queryByRole('link')).not.toBeInTheDocument();
  });
});
