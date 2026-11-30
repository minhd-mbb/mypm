import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { clearDrafts, useDrafts } from '../../modules/projects/store/drafts';
import { queue, useData } from '../../modules/projects/store/data';
import { useSession } from '../../shared/auth/session';
import { FAKE_PASSWORD, FAKE_USER, resetStore, type FakeApi } from '../../test/api';
import App from '../App';
import { reloadToLogin } from './reload';

vi.mock('./reload', () => ({ reloadToLogin: vi.fn() }));

const LEAF = 's1-p1-e1-t3-u1';
let api: FakeApi;

beforeEach(() => {
  clearDrafts();
  api = resetStore();
  vi.mocked(reloadToLogin).mockClear();
});

const open = (path: string) => {
  window.history.pushState({}, '', path);
  render(<App />);
};
/** Mở ứng dụng khi chưa đăng nhập. */
const openSignedOut = (path: string) => {
  api.signedIn = false;
  useSession.setState({ status: 'unknown', user: null });
  open(path);
};
const button = (name: string) => screen.getByRole('button', { name });
const passwordBox = () => screen.getByLabelText('Mật khẩu');
const signIn = async (password = FAKE_PASSWORD) => {
  await userEvent.type(screen.getByRole('textbox', { name: 'Tên đăng nhập' }), FAKE_USER.username);
  await userEvent.type(passwordBox(), password);
  await userEvent.click(button('Đăng nhập'));
};
const form = () => screen.findByRole('button', { name: 'Đăng nhập' });

describe('cổng đăng nhập', () => {
  it('chưa đăng nhập thì chỉ có form, không gọi API dữ liệu', async () => {
    const fetched = vi.spyOn(globalThis, 'fetch');
    openSignedOut('/projects/list?scope=s1-p1-e1');
    await form();
    expect(window.location.pathname).toBe('/login');
    expect(screen.queryByRole('navigation', { name: 'Module' })).not.toBeInTheDocument();
    expect(screen.queryByText(/DB:/)).not.toBeInTheDocument();
    expect(screen.getByText(/MyPM · Build/)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Feedback' })).not.toBeInTheDocument();
    expect(fetched.mock.calls.map(([url]) => url)).toEqual(expect.not.arrayContaining(['/api/items', '/api/health']));
    expect(api.reads).toBe(0);
  });

  it('đăng nhập đúng thì quay lại đúng địa chỉ', async () => {
    openSignedOut('/projects/list?scope=s1-p1-e1');
    await form();
    await signIn();
    expect(await screen.findByRole('table')).toBeInTheDocument();
    expect(button('Feedback')).toBeInTheDocument();
    expect(window.location.pathname + window.location.search).toBe('/projects/list?scope=s1-p1-e1');
  });

  it('giữ cả phần sau dấu # của địa chỉ', async () => {
    openSignedOut('/settings/data#muc-2');
    await form();
    await signIn();
    await waitFor(() => expect(window.location.pathname).toBe('/settings/data'));
    expect(window.location.hash).toBe('#muc-2');
  });

  it('sai mật khẩu thì báo lỗi, giữ tên đã gõ', async () => {
    openSignedOut('/');
    await form();
    await signIn('mat-khau-sai-roi');
    expect(await screen.findByRole('alert')).toHaveTextContent('Tên đăng nhập hoặc mật khẩu không đúng.');
    expect(screen.getByRole('textbox', { name: 'Tên đăng nhập' })).toHaveValue(FAKE_USER.username);
  });

  it('chưa nhập đủ thì chưa bấm được; hiện, ẩn được mật khẩu', async () => {
    openSignedOut('/');
    await form();
    expect(button('Đăng nhập')).toBeDisabled();
    expect(passwordBox()).toHaveAttribute('type', 'password');
    expect(passwordBox()).toHaveAttribute('autocomplete', 'current-password');
    await userEvent.click(button('Hiện mật khẩu'));
    expect(passwordBox()).toHaveAttribute('type', 'text');
    await userEvent.click(button('Ẩn mật khẩu'));
    expect(passwordBox()).toHaveAttribute('type', 'password');
  });

  it('next trỏ ra ngoài thì về trang chính', async () => {
    openSignedOut('/login?next=//x.example.test');
    await form();
    await signIn();
    await waitFor(() => expect(window.location.pathname).toBe('/projects/list'));
  });

  it('API tắt thì báo lỗi kèm Thử lại', async () => {
    api.down = true;
    useSession.setState({ status: 'unknown', user: null });
    open('/projects/list');
    expect(await screen.findByText('Không kết nối được')).toBeInTheDocument();
    api.down = false;
    await userEvent.click(button('Thử lại'));
    expect(await screen.findByRole('table')).toBeInTheDocument();
  });

  it('hết phiên giữa chừng: đăng nhập lại thấy chữ đang gõ, thay đổi được gửi', async () => {
    open(`/projects/list?item=${LEAF}`);
    const name = await screen.findByRole('textbox', { name: 'Tên' });
    await userEvent.type(name, ' đang gõ');
    api.signedIn = false;
    await act(async () => {
      useData.getState().update(LEAF, { status: 'pending' });
      await queue.flush();
    });
    await form();
    expect(screen.getByText('1 thay đổi chờ đăng nhập')).toBeInTheDocument();
    await signIn();
    expect(await screen.findByRole('textbox', { name: 'Tên' })).toHaveValue(`${api.items[LEAF].name} đang gõ`);
    await waitFor(() => expect(api.sent).toEqual([[{ op: 'patch', id: LEAF, fields: { status: 'pending', progress: 99 } }]]));
  });
});

describe('đăng xuất', () => {
  const start = async () => {
    open('/projects/list');
    await screen.findByRole('table');
  };

  it('đăng xuất rồi tải lại trang đăng nhập', async () => {
    await start();
    await userEvent.click(button('Đăng xuất'));
    await waitFor(() => expect(reloadToLogin).toHaveBeenCalledOnce());
    expect(api.logouts).toBe(1);
  });

  it('còn chữ chưa lưu thì hỏi trước', async () => {
    await start();
    act(() => useDrafts.getState().edit(LEAF, 'name', 'Chưa lưu'));
    await userEvent.click(button('Đăng xuất'));
    const question = () => screen.getByRole('dialog', { name: 'Đăng xuất?' });
    await userEvent.click(within(question()).getByRole('button', { name: 'Ở lại' }));
    expect(api.logouts).toBe(0);
    await userEvent.click(button('Đăng xuất'));
    await userEvent.click(within(question()).getByRole('button', { name: 'Đăng xuất' }));
    await waitFor(() => expect(reloadToLogin).toHaveBeenCalledOnce());
    expect(useDrafts.getState().drafts).toEqual({});
  });

  /** Giữ lại phản hồi của một địa chỉ cho tới khi gọi hàm trả về. */
  const hold = (path: string) => {
    const real = globalThis.fetch;
    let release!: () => void;
    const gate = new Promise<void>((resolve) => (release = resolve));
    vi.stubGlobal('fetch', async (url: string, init?: RequestInit) => {
      if (url === path) await gate;
      return real(url, init);
    });
    return () => act(async () => release());
  };

  it.each([
    ['đang gửi thay đổi', '/api/changes'],
    ['đang đăng xuất', '/api/auth/logout'],
  ])('lúc %s thì không sửa được gì nữa', async (_, path) => {
    await start();
    act(() => void useData.getState().update(LEAF, { status: 'pending' }));
    const release = hold(path);
    await userEvent.click(button('Đăng xuất'));
    const waiting = await screen.findByRole('dialog', { name: 'Đang đăng xuất' });
    // Hộp thoại chặn phần còn lại của trang và không đóng được bằng Esc.
    expect(screen.queryByRole('table')).not.toBeInTheDocument();
    await userEvent.keyboard('{Escape}');
    expect(waiting).toBeInTheDocument();
    await release();
    await waitFor(() => expect(reloadToLogin).toHaveBeenCalledOnce());
    expect(api.sent).toHaveLength(1);
  });

  it('đăng xuất không được thì bỏ chặn và vẫn ở lại', async () => {
    await start();
    const real = globalThis.fetch;
    vi.stubGlobal('fetch', async (url: string, init?: RequestInit) => {
      if (url === '/api/auth/logout') throw new TypeError('Failed to fetch');
      return real(url, init);
    });
    await userEvent.click(button('Đăng xuất'));
    const problem = await screen.findByRole('dialog', { name: 'Chưa đăng xuất được' });
    expect(screen.queryByRole('dialog', { name: 'Đang đăng xuất' })).not.toBeInTheDocument();
    await userEvent.click(within(problem).getByRole('button', { name: 'Đóng' }));
    expect(screen.getByRole('table')).toBeInTheDocument();
    expect(reloadToLogin).not.toHaveBeenCalled();
  });

  it('chưa lưu được thì không đăng xuất', async () => {
    await start();
    act(() => void useData.getState().update(LEAF, { status: 'pending' }));
    api.failWrites = true;
    await userEvent.click(button('Đăng xuất'));
    expect(await screen.findByRole('dialog', { name: 'Chưa lưu được thay đổi' })).toBeInTheDocument();
    expect(api.logouts).toBe(0);
    expect(reloadToLogin).not.toHaveBeenCalled();
  });
});
