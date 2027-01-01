import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi, type MockInstance } from 'vitest';
import { formatDateTime } from '../../shared/lib/dates';
import { useFloatMessages } from '../../shared/lib/floatMessage';
import { resetStore, type FakeApi } from '../../test/api';
import { EMPTY_DOC } from './domain/content';
import NotesModule from './NotesModule';
import { useNotesView } from './store/view';

let api: FakeApi;
let url = '';
let requests: MockInstance<typeof fetch>;
function Probe() {
  const location = useLocation();
  url = location.pathname + location.search;
  return null;
}
const show = (start = '/notes') =>
  render(
    <MemoryRouter initialEntries={[start]}>
      <Routes>
        <Route path="/notes/*" element={<NotesModule />} />
      </Routes>
      <Probe />
    </MemoryRouter>,
  );

const tree = () => screen.getByRole('list', { name: 'Cây folder' });
/** Tên folder, note đang hiện trên cây (không kể dòng gốc), theo thứ tự. */
const rows = () => within(tree()).queryAllByTestId('row-name').map((row) => row.textContent);
const inTree = (name: string) => within(tree()).getByRole('button', { name });
const expand = (name: string) => userEvent.click(within(tree()).getByRole('button', { name: `Mở nhánh ${name}` }));
const collapse = (name: string) => userEvent.click(within(tree()).getByRole('button', { name: `Đóng nhánh ${name}` }));
const path = () => screen.getByRole('navigation', { name: 'Đường dẫn' });
/** Các lần đã đọc danh sách note, theo folder. */
const listed = () =>
  requests.mock.calls.map((call) => String(call[0])).flatMap((u) => (u.startsWith('/api/notes?folder=') ? [u.split('=')[1]] : []));
const menuOf = async (name: string, action: string) => {
  await userEvent.click(within(tree()).getByRole('button', { name: `Thao tác với ${name}` }));
  await userEvent.click(screen.getByRole('menuitem', { name: action }));
};
const messages = () => useFloatMessages.getState().items.map((m) => m.content);
const note = (title: string, folderId: string | null, day: number) => ({
  title,
  content: EMPTY_DOC,
  folderId,
  version: 1,
  updatedAt: `2026-12-${String(day).padStart(2, '0')}T00:00:00.000Z`,
});
const ROOT_ROWS = ['Cá nhân', 'Công việc', 'Không có tiêu đề', 'Anh', 'Bánh'];
const ready = () => waitFor(() => expect(rows()).toEqual(ROOT_ROWS));

beforeEach(() => {
  api = resetStore();
  requests = vi.spyOn(globalThis, 'fetch');
  useNotesView.setState({ opened: {}, sort: 'updated' });
  api.noteFolders = [
    { id: 'a', parentId: null, name: 'Công việc' },
    { id: 'b', parentId: 'a', name: 'Năm' },
    { id: 'c', parentId: 'b', name: 'Họp' },
    { id: 'd', parentId: null, name: 'Cá nhân' },
  ];
  api.notes = { n1: note('Bánh', null, 1), n2: note('', null, 3), n3: note('Anh', null, 2), n4: note('Trong năm', 'b', 1) };
});
afterEach(() => {
  requests.mockRestore();
  delete (window as { matchMedia?: unknown }).matchMedia;
});

describe('Notes: một cây folder kèm note', () => {
  it('gốc: folder trước, note sau, mới sửa trước; tiêu đề trống có chữ thay', async () => {
    show();
    await ready();
  });

  it('folder đóng sẵn và chưa đọc danh sách của nó; mở ra mới đọc, đúng một lần', async () => {
    show();
    await ready();
    expect(listed()).toEqual(['root']);
    await expand('Công việc');
    await expand('Năm');
    await waitFor(() => expect(rows()).toEqual(['Cá nhân', 'Công việc', 'Năm', 'Họp', 'Trong năm', ...ROOT_ROWS.slice(2)]));
    await collapse('Năm');
    await expand('Năm');
    expect(listed().sort()).toEqual(['a', 'b', 'root']);
  });

  it('sắp theo ngày sửa theo thời điểm thật, không theo chữ (múi giờ khác nhau)', async () => {
    api.notes = {
      n1: { ...note('Sớm', null, 1), updatedAt: '2026-12-15T09:00:00+07:00' },
      n2: { ...note('Muộn', null, 1), updatedAt: '2026-12-15T03:00:00.000Z' },
    };
    show();
    await waitFor(() => expect(rows()).toEqual(['Cá nhân', 'Công việc', 'Muộn', 'Sớm']));
  });

  it('sắp theo tên', async () => {
    show();
    await ready();
    await userEvent.click(screen.getByRole('radio', { name: 'Tên' }));
    expect(rows()).toEqual(['Cá nhân', 'Công việc', 'Anh', 'Bánh', 'Không có tiêu đề']);
  });

  it('dòng note mô tả bằng ngày giờ; dòng folder mô tả bằng số note nằm trực tiếp', async () => {
    show();
    await ready();
    const when = formatDateTime(api.notes.n3.updatedAt);
    expect(inTree('Anh')).toHaveAccessibleDescription(when);
    await expand('Công việc');
    expect(inTree('Năm')).toHaveAccessibleDescription('1 note');
    expect(inTree('Công việc')).not.toHaveAccessibleDescription();
  });

  it('hàng trên cùng: chữ Sắp xếp, hai nút icon; tooltip nói tạo vào folder nào', async () => {
    show('/notes?folder=a');
    await waitFor(() => expect(inTree('Năm')).toBeInTheDocument());
    for (const name of ['Folder mới', 'Note mới']) {
      expect(screen.getAllByRole('button', { name })[0]).toHaveTextContent(/^$/);
    }
    await userEvent.hover(screen.getAllByRole('button', { name: 'Note mới' })[0]);
    expect(screen.getByRole('tooltip')).toHaveTextContent('Note mới trong Công việc');
    expect(screen.getByText('Sắp xếp')).toBeInTheDocument();
  });

  it('bấm folder: chọn và mở; đường dẫn ở header theo folder, bấm quay lại được', async () => {
    show();
    await ready();
    await userEvent.click(inTree('Công việc'));
    expect(url).toBe('/notes?folder=a');
    await userEvent.click(await within(tree()).findByRole('button', { name: 'Năm' }));
    expect(url).toBe('/notes?folder=b');
    expect(path()).toHaveTextContent('Notes/Công việc/Năm');
    await userEvent.click(within(path()).getByRole('button', { name: 'Công việc' }));
    expect(url).toBe('/notes?folder=a');
    expect(screen.getByRole('heading', { level: 1, name: 'Notes' })).toBeInTheDocument();
  });

  it('địa chỉ trỏ tới folder sâu thì cấp cha tự mở; đóng lại thì giữ đóng', async () => {
    show('/notes?folder=b');
    await waitFor(() => expect(rows()).toContain('Trong năm'));
    await collapse('Công việc');
    expect(rows()).toEqual(ROOT_ROWS);
  });

  it('địa chỉ chỉ có note trong folder: cây mở tới note, đường dẫn theo folder chứa note', async () => {
    show('/notes?note=n4');
    await waitFor(() => expect(rows()).toContain('Trong năm'));
    expect(inTree('Trong năm')).toHaveAttribute('aria-current', 'true');
    expect(path()).toHaveTextContent('Notes/Công việc/Năm');
    await collapse('Năm');
    expect(rows()).not.toContain('Trong năm');
  });

  it('bấm note trong folder: địa chỉ là folder chứa note', async () => {
    show();
    await ready();
    await expand('Công việc');
    await expand('Năm');
    await userEvent.click(await within(tree()).findByRole('button', { name: 'Trong năm' }));
    expect(url).toBe('/notes?folder=b&note=n4');
  });

  it('folder trống, đọc lỗi thì có Thử lại', async () => {
    show();
    await ready();
    api.failReads = true;
    await expand('Cá nhân');
    expect(await within(tree()).findByText('Không tải được.')).toBeInTheDocument();
    api.failReads = false;
    await userEvent.click(within(tree()).getByRole('button', { name: 'Thử lại' }));
    expect(await within(tree()).findByText('Folder trống')).toBeInTheDocument();
  });

  it('cấp 3 không có nút Folder mới', async () => {
    show('/notes?folder=c');
    await waitFor(() => expect(path()).toHaveTextContent('Họp'));
    expect(screen.queryByRole('button', { name: 'Folder mới' })).not.toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: 'Note mới' }).length).toBeGreaterThan(0);
  });

  it('dưới 1024px: chưa chọn note thì cây nằm trong vùng nội dung; đã chọn thì có nút quay lại', async () => {
    window.matchMedia = ((query: string) => ({
      matches: query.includes('max-width'),
      addEventListener: () => {},
      removeEventListener: () => {},
    })) as unknown as typeof window.matchMedia;
    show();
    const main = within(screen.getByRole('main'));
    expect(await main.findByRole('list', { name: 'Cây folder' })).toBeInTheDocument();
    await userEvent.click(await main.findByRole('button', { name: 'Anh' }));
    expect(await main.findByRole('button', { name: 'Quay lại danh sách' })).toBeInTheDocument();
    expect(main.queryByRole('list', { name: 'Cây folder' })).not.toBeInTheDocument();
  });

  it('địa chỉ trỏ tới folder, note không có thì bỏ và báo', async () => {
    show('/notes?folder=khong-co');
    await waitFor(() => expect(url).toBe('/notes'));
    expect(messages()).toContain('Không tìm thấy folder.');
  });

  it('note không có', async () => {
    show('/notes?folder=a&note=khong-co');
    await waitFor(() => expect(url).toBe('/notes?folder=a'));
    expect(messages()).toContain('Không tìm thấy note.');
  });
});

describe('Notes: tạo, đổi tên, chuyển, xóa', () => {
  it('Folder mới: tạo trong folder đang chọn, ô tên mở sẵn', async () => {
    show('/notes?folder=d');
    await userEvent.click(await screen.findByRole('button', { name: 'Folder mới' }));
    const input = await screen.findByRole('textbox', { name: 'Tên folder' });
    expect(input).toHaveValue('Folder mới');
    expect(input).toHaveFocus();
    await userEvent.clear(input);
    await userEvent.type(input, 'Sách{Enter}');
    await waitFor(() => expect(api.noteFolders.find((f) => f.name === 'Sách')).toMatchObject({ parentId: 'd' }));
    expect(screen.queryByRole('textbox', { name: 'Tên folder' })).not.toBeInTheDocument();
  });

  it('Note mới: tạo ở folder đang chọn và mở ngay', async () => {
    show('/notes?folder=d');
    await waitFor(() => expect(tree()).toBeInTheDocument());
    await userEvent.click(screen.getAllByRole('button', { name: 'Note mới' })[0]);
    await waitFor(() => expect(url).toMatch(/^\/notes\?folder=d&note=.+/));
    expect(Object.values(api.notes).filter((n) => n.folderId === 'd')).toHaveLength(1);
    await waitFor(() => expect(rows()).toEqual(['Cá nhân', 'Không có tiêu đề', ...ROOT_ROWS.slice(1)]));
  });

  it('đổi tên folder và note ngay trên dòng; Esc thì bỏ', async () => {
    show();
    await ready();
    await menuOf('Công việc', 'Đổi tên');
    const folder = screen.getByRole('textbox', { name: 'Tên folder' });
    expect(folder).toHaveFocus();
    await userEvent.clear(folder);
    await userEvent.type(folder, 'Việc{Enter}');
    await waitFor(() => expect(api.noteFolders[0].name).toBe('Việc'));

    await menuOf('Anh', 'Đổi tên');
    const title = screen.getByRole('textbox', { name: 'Tên note' });
    expect(title).toHaveFocus();
    await userEvent.clear(title);
    await userEvent.type(title, 'Em{Enter}');
    await waitFor(() => expect(api.notes.n3.title).toBe('Em'));

    await menuOf('Bánh', 'Đổi tên');
    await userEvent.type(screen.getByRole('textbox', { name: 'Tên note' }), ' mì{Escape}');
    expect(api.notes.n1.title).toBe('Bánh');
  });

  it('bấm chuột phải mở cùng menu', async () => {
    show();
    await ready();
    fireEvent.contextMenu(inTree('Bánh'));
    expect(screen.getByRole('menuitem', { name: 'Đổi tên' })).toBeInTheDocument();
  });

  it('xóa folder: nêu đúng số bị xóa theo; đang xem bên trong thì về folder cha', async () => {
    show('/notes?folder=a&note=n4');
    await waitFor(() => expect(rows()).toContain('Trong năm'));
    await menuOf('Năm', 'Xóa');
    expect(await screen.findByRole('dialog')).toHaveTextContent('“Năm” cùng 1 folder con và 1 note sẽ bị xóa. Không hoàn tác được.');
    await userEvent.click(screen.getByRole('button', { name: 'Xóa' }));
    await waitFor(() => expect(api.noteFolders.map((f) => f.id)).toEqual(['a', 'd']));
    expect(api.notes.n4).toBeUndefined();
    await waitFor(() => expect(url).toBe('/notes?folder=a'));
    expect(messages()).not.toContain('Không tìm thấy note.');
  });

  it('xóa folder đang đứng bên trong (qua cây) không báo "không tìm thấy"', async () => {
    show('/notes');
    await ready();
    await menuOf('Công việc', 'Xóa');
    await userEvent.click(await screen.findByRole('button', { name: 'Hủy' }));
    expect(api.noteFolders).toHaveLength(4);
    await menuOf('Công việc', 'Xóa');
    await userEvent.click(await screen.findByRole('button', { name: 'Xóa' }));
    await waitFor(() => expect(rows()).toEqual(['Cá nhân', ...ROOT_ROWS.slice(2)]));
    expect(messages()).toEqual([]);
  });

  it('xóa note đang mở thì đóng trình soạn', async () => {
    show('/notes?note=n1');
    await ready();
    await menuOf('Bánh', 'Xóa');
    expect(await screen.findByRole('dialog')).toHaveTextContent('“Bánh” sẽ bị xóa. Không hoàn tác được.');
    await userEvent.click(screen.getByRole('button', { name: 'Xóa' }));
    await waitFor(() => expect(url).toBe('/notes'));
    expect(api.notes.n1).toBeUndefined();
    expect(messages()).toEqual([]);
  });

  it('Chuyển tới…: đích không hợp lệ bị khóa', async () => {
    show();
    await ready();
    await menuOf('Công việc', 'Chuyển tới…');
    const dialog = await screen.findByRole('dialog');
    const target = (name: string) => within(dialog).getByRole('radio', { name });
    // Đang ở gốc; không vào chính nó, con nó, hay làm quá 3 cấp (cao 3 + sâu 1).
    for (const name of ['Notes', 'Công việc', 'Năm', 'Họp', 'Cá nhân']) expect(target(name)).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Chuyển' })).toBeDisabled();
  });

  it('Chuyển tới…: chuyển note sang folder khác', async () => {
    show();
    await ready();
    await menuOf('Bánh', 'Chuyển tới…');
    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByRole('radio', { name: 'Notes' })).toBeDisabled();
    await userEvent.click(within(dialog).getByRole('radio', { name: 'Năm' }));
    await userEvent.click(screen.getByRole('button', { name: 'Chuyển' }));
    await waitFor(() => expect(api.notes.n1.folderId).toBe('b'));
    await waitFor(() => expect(rows()).not.toContain('Bánh'));
    // Folder đích đang đóng: mở ra thì thấy note vừa chuyển tới.
    await expand('Công việc');
    await expand('Năm');
    await waitFor(() => expect(rows()).toContain('Bánh'));
  });

  it('kéo note thả lên folder trên cây; kéo folder vào con của nó thì không nhận', async () => {
    show();
    await ready();
    const data = new Map<string, string>();
    const dataTransfer = { setData: (type: string, value: string) => data.set(type, value), getData: (type: string) => data.get(type) ?? '' };

    await expand('Công việc');
    fireEvent.dragStart(inTree('Công việc'), { dataTransfer });
    // `fireEvent` trả `false` khi đích gọi `preventDefault`, tức là nhận thả.
    expect(fireEvent.dragOver(inTree('Năm'), { dataTransfer })).toBe(true);
    fireEvent.dragEnd(inTree('Công việc'), { dataTransfer });

    fireEvent.dragStart(inTree('Bánh'), { dataTransfer });
    expect(fireEvent.dragOver(inTree('Cá nhân'), { dataTransfer })).toBe(false);
    fireEvent.drop(inTree('Cá nhân'), { dataTransfer });
    await waitFor(() => expect(api.notes.n1.folderId).toBe('d'));
  });
});
