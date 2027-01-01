import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { EMPTY_DOC } from '../../modules/notes/domain/content';
import { useNotes } from '../../modules/notes/store/notes';
import { clearDrafts, useDrafts } from '../../modules/projects/store/drafts';
import { queue, useData } from '../../modules/projects/store/data';
import { useSession } from '../../shared/auth/session';
import { FAKE_PASSWORD, FAKE_USER, resetStore, type FakeApi } from '../../test/api';
import App from '../App';
import { useAccount } from './accountStore';
import { reloadToLogin } from './reload';

vi.mock('./reload', () => ({ reloadToLogin: vi.fn() }));

const LEAF = 's1-p1-e1-t3-u1';
let api: FakeApi;

beforeEach(() => {
  clearDrafts();
  useAccount.getState().closeChange();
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

  const WRONG = 'Sai username hoặc password, hãy thử lại.';
  const code = () => screen.getByRole('textbox', { name: 'Mã xác nhận' });
  const alert = () => screen.getByRole('alert');
  const picture = () => screen.getByRole('img', { name: 'Ảnh mã xác nhận' });
  const retry = async (answer: string) => {
    await userEvent.type(code(), answer);
    await userEvent.click(button('Đăng nhập'));
  };

  it('sai mật khẩu thì báo lỗi, giữ tên đã gõ và hiện mã xác nhận', async () => {
    openSignedOut('/');
    await form();
    expect(screen.queryByRole('textbox', { name: 'Mã xác nhận' })).not.toBeInTheDocument();
    await signIn('mat-khau-sai-roi');
    expect(await screen.findByRole('alert')).toHaveTextContent(WRONG);
    expect(alert().textContent).toBe(WRONG);
    expect(screen.getByRole('textbox', { name: 'Tên đăng nhập' })).toHaveValue(FAKE_USER.username);
    expect(picture()).toHaveAttribute('src', expect.stringContaining('data:image/svg+xml'));
    expect(button('Đăng nhập')).toBeDisabled();
  });

  it('cùng thông báo lặp lại thì thêm số lượt; đổi thông báo thì đếm lại', async () => {
    openSignedOut('/');
    await form();
    await signIn('mat-khau-sai-roi');
    await screen.findByRole('alert');
    await retry('acdef');
    await waitFor(() => expect(alert().textContent).toBe(`${WRONG} (2)`));
    await retry('acdef');
    await waitFor(() => expect(alert().textContent).toBe(`${WRONG} (3)`));
    await retry('XXXXX');
    await waitFor(() => expect(alert().textContent).toBe('Mã xác nhận không đúng, hãy thử lại.'));
    expect(code()).toHaveValue('');
    await retry('acdef');
    await waitFor(() => expect(alert().textContent).toBe(WRONG));
  });

  it('Đổi mã lấy ảnh khác và xóa chữ đã gõ', async () => {
    openSignedOut('/');
    await form();
    await signIn('mat-khau-sai-roi');
    await screen.findByRole('alert');
    const before = picture().getAttribute('src');
    await userEvent.type(code(), 'AB');
    await userEvent.click(button('Đổi mã'));
    await waitFor(() => expect(picture().getAttribute('src')).not.toBe(before));
    expect(code()).toHaveValue('');
  });

  it('tài khoản bị khóa thì báo cần active', async () => {
    api.inactive = true;
    openSignedOut('/');
    await form();
    await signIn();
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'User cần active trước khi sử dụng, thông báo admin để thực hiện.',
    );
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

describe('thanh trạng thái theo module', () => {
  it('ở Notes hiện trạng thái lưu của note', async () => {
    openSignedOut('/notes');
    await form();
    await signIn();
    await screen.findByRole('list', { name: 'Cây folder' });
    act(() => useNotes.setState({ docs: { n1: { title: '', content: EMPTY_DOC, folderId: null, version: 1 } } }));
    act(() => useNotes.getState().edit('n1', { title: 'x' }));
    expect(screen.getByText(/^Thay đổi chờ lưu/)).toBeInTheDocument();
  });
});

describe('đăng xuất', () => {
  const start = async () => {
    open('/projects/list');
    await screen.findByRole('table');
  };
  const askSignOut = async () => {
    await userEvent.click(button('Tài khoản thu-nghiem'));
    await userEvent.click(button('Đăng xuất'));
  };
  const answer = (dialog: string, choice: string) =>
    userEvent.click(within(screen.getByRole('dialog', { name: dialog })).getByRole('button', { name: choice }));
  const signOut = async () => {
    await askSignOut();
    await answer('Đăng xuất?', 'Đăng xuất');
  };

  it('bấm Đăng xuất thì hỏi trước và chờ trả lời', async () => {
    await start();
    await askSignOut();
    expect(screen.getByRole('dialog', { name: 'Đăng xuất?' })).toBeInTheDocument();
    expect(api.logouts).toBe(0);
    await answer('Đăng xuất?', 'Ở lại');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.getByRole('table')).toBeInTheDocument();
    expect(api.logouts).toBe(0);
    expect(reloadToLogin).not.toHaveBeenCalled();
  });

  it('đăng xuất rồi tải lại trang đăng nhập', async () => {
    await start();
    await signOut();
    await waitFor(() => expect(reloadToLogin).toHaveBeenCalledOnce());
    expect(api.logouts).toBe(1);
  });

  it('còn chữ chưa lưu thì hỏi thêm trước khi bỏ', async () => {
    await start();
    act(() => useDrafts.getState().edit(LEAF, 'name', 'Chưa lưu'));
    await signOut();
    await answer('Bỏ nội dung chưa lưu?', 'Ở lại');
    expect(api.logouts).toBe(0);
    await signOut();
    await answer('Bỏ nội dung chưa lưu?', 'Đăng xuất');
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
    await signOut();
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
    await signOut();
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
    await signOut();
    expect(await screen.findByRole('dialog', { name: 'Chưa lưu được thay đổi' })).toBeInTheDocument();
    expect(api.logouts).toBe(0);
    expect(reloadToLogin).not.toHaveBeenCalled();
  });
});

describe('menu tài khoản', () => {
  const start = async () => {
    open('/projects/list');
    await screen.findByRole('table');
  };

  it('bấm avatar thấy username, Đổi mật khẩu và Đăng xuất', async () => {
    await start();
    expect(button('Tài khoản thu-nghiem')).toHaveTextContent('T');
    expect(screen.queryByRole('button', { name: 'Đăng xuất' })).not.toBeInTheDocument();
    await userEvent.click(button('Tài khoản thu-nghiem'));
    expect(screen.getByText('thu-nghiem')).toBeInTheDocument();
    expect(button('Đổi mật khẩu')).toBeInTheDocument();
    expect(button('Đăng xuất')).toBeInTheDocument();
  });

  const dialog = (name: string) => screen.getByRole('dialog', { name });
  const askChange = async () => {
    await start();
    await userEvent.click(button('Tài khoản thu-nghiem'));
    await userEvent.click(button('Đổi mật khẩu'));
  };
  const currentStep = async (password: string) => {
    await userEvent.type(screen.getByLabelText('Mật khẩu hiện tại'), password);
    await userEvent.click(button('Tiếp tục'));
  };
  const newStep = async (first: string, second = first) => {
    await userEvent.type(await screen.findByLabelText('Mật khẩu mới'), first);
    await userEvent.type(screen.getByLabelText('Nhập lại mật khẩu mới'), second);
    await userEvent.click(within(dialog('Đổi mật khẩu')).getByRole('button', { name: 'Đổi mật khẩu' }));
  };

  it('sai mật khẩu hiện tại thì ở lại bước 1', async () => {
    await askChange();
    await currentStep('mat-khau-sai');
    expect(await screen.findByRole('alert')).toHaveTextContent('Mật khẩu hiện tại không đúng.');
    expect(screen.queryByLabelText('Mật khẩu mới')).not.toBeInTheDocument();
  });

  it('hai lần nhập khác nhau hoặc quá ngắn thì không đổi', async () => {
    await askChange();
    await currentStep(FAKE_PASSWORD);
    await newStep('mat-khau-moi-1', 'mat-khau-moi-2');
    expect(await screen.findByRole('alert')).toHaveTextContent('Hai lần nhập không giống nhau.');
    await userEvent.clear(screen.getByLabelText('Mật khẩu mới'));
    await userEvent.clear(screen.getByLabelText('Nhập lại mật khẩu mới'));
    await newStep('ngan');
    await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent('Mật khẩu cần ít nhất 8 ký tự.'));
    expect(api.passwordChanges).toEqual([]);
  });

  it('mọi ô mật khẩu đều có con mắt', async () => {
    await askChange();
    expect(within(dialog('Đổi mật khẩu')).getAllByRole('button', { name: 'Hiện mật khẩu' })).toHaveLength(1);
    await currentStep(FAKE_PASSWORD);
    await screen.findByLabelText('Mật khẩu mới');
    expect(within(dialog('Đổi mật khẩu')).getAllByRole('button', { name: 'Hiện mật khẩu' })).toHaveLength(2);
  });

  it('đổi xong: hộp thoại một nút, gửi thay đổi trước, đăng nhập lại thì đăng xuất', async () => {
    await askChange();
    act(() => void useData.getState().update(LEAF, { status: 'pending' }));
    await currentStep(FAKE_PASSWORD);
    await newStep('mat-khau-moi-1');
    const done = await screen.findByRole('dialog', { name: 'Đổi mật khẩu thành công' });
    expect(api.sent).toHaveLength(1);
    expect(api.passwordChanges).toEqual(['mat-khau-moi-1']);
    expect(within(done).getAllByRole('button')).toHaveLength(1);
    // Request khác thấy phiên đã thu hồi cũng không bật thêm hộp thoại.
    await act(() => useSession.getState().verify());
    expect(screen.queryByRole('dialog', { name: 'User cần đăng nhập lại' })).not.toBeInTheDocument();
    await userEvent.keyboard('{Escape}');
    await userEvent.click(within(done).getByRole('button', { name: 'Đăng nhập lại' }));
    await waitFor(() => expect(reloadToLogin).toHaveBeenCalledOnce());
    expect(api.logouts).toBe(1);
  });

  it('chưa gửi được thay đổi thì không đổi mật khẩu', async () => {
    await askChange();
    act(() => void useData.getState().update(LEAF, { status: 'pending' }));
    api.failWrites = true;
    await currentStep(FAKE_PASSWORD);
    await newStep('mat-khau-moi-1');
    expect(await screen.findByRole('alert')).toHaveTextContent('Chưa lưu được thay đổi');
    expect(api.passwordChanges).toEqual([]);
  });
});

describe('buộc đăng nhập lại', () => {
  const popup = () => screen.findByRole('dialog', { name: 'User cần đăng nhập lại' });
  const start = async () => {
    open('/projects/list');
    await screen.findByRole('table');
  };

  it('API báo phiên bị thu hồi: hộp thoại không đóng được; bỏ thay đổi, đăng xuất', async () => {
    await start();
    api.revoked = true;
    await act(async () => {
      useData.getState().update(LEAF, { status: 'pending' });
      await queue.flush();
    });
    const asked = await popup();
    expect(asked).toHaveTextContent('chưa lưu sẽ bị bỏ');
    expect(within(asked).getAllByRole('button')).toHaveLength(1);
    await userEvent.keyboard('{Escape}');
    expect(asked).toBeInTheDocument();
    await userEvent.click(within(asked).getByRole('button', { name: 'Đăng nhập lại' }));
    await waitFor(() => expect(reloadToLogin).toHaveBeenCalledOnce());
    expect(api.logouts).toBe(1);
    // Không còn gì chờ gửi nên tải lại trang không bị hỏi "rời trang?".
    expect(queue.status().count).toBe(0);
  });

  it('đổi route thì kiểm phiên', async () => {
    await start();
    api.revoked = true;
    await userEvent.click(screen.getByRole('link', { name: 'Cài đặt' }));
    expect(await popup()).toBeInTheDocument();
  });

  it('tab hiện lại thì kiểm phiên', async () => {
    await start();
    api.revoked = true;
    await act(async () => void document.dispatchEvent(new Event('visibilitychange')));
    expect(await popup()).toBeInTheDocument();
  });

  it('mở trang bằng phiên đã thu hồi thì cũng báo', async () => {
    api.revoked = true;
    useSession.setState({ status: 'unknown', user: null });
    open('/projects/list');
    expect(await popup()).toBeInTheDocument();
  });
});

describe('thanh trạng thái khi chưa đăng nhập', () => {
  it('màn đăng nhập mang logo của ứng dụng', async () => {
    openSignedOut('/login');
    await screen.findByRole('button', { name: 'Đăng nhập' });
    expect(document.querySelector('form img[src="/apps.png"]')).not.toBeNull();
  });

  it('màn đăng nhập không báo "Saved"', async () => {
    useData.setState({ loadState: 'ready' });
    openSignedOut('/login');
    await screen.findByRole('button', { name: 'Đăng nhập' });
    expect(screen.queryByText('Saved')).not.toBeInTheDocument();
  });
});
