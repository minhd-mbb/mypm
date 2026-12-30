import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router';
import { beforeEach, describe, expect, it } from 'vitest';
import { formatDateTime } from '../../shared/lib/dates';
import { useFloatMessages } from '../../shared/lib/floatMessage';
import { resetStore, type FakeApi } from '../../test/api';
import { EMPTY_DOC } from './domain/content';
import NotesModule from './NotesModule';
import { useNotesView } from './store/view';

let api: FakeApi;
let url = '';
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

const list = () => screen.getByRole('list', { name: 'Nội dung folder' });
const tree = () => screen.getByRole('list', { name: 'Cây folder' });
/** Tên các dòng trong cột danh sách, theo thứ tự hiện. */
const rows = () => within(list()).queryAllByTestId('row-name').map((row) => row.textContent);
const inList = (name: string) => within(list()).getByRole('button', { name });
const inTree = (name: string) => within(tree()).getByRole('button', { name });
const menuOf = async (name: string, action: string) => {
  await userEvent.click(within(list()).getByRole('button', { name: `Thao tác với ${name}` }));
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

beforeEach(() => {
  api = resetStore();
  useNotesView.setState({ closed: {}, sort: 'updated' });
  api.noteFolders = [
    { id: 'a', parentId: null, name: 'Công việc' },
    { id: 'b', parentId: 'a', name: 'Năm' },
    { id: 'c', parentId: 'b', name: 'Họp' },
    { id: 'd', parentId: null, name: 'Cá nhân' },
  ];
  api.notes = { n1: note('Bánh', null, 1), n2: note('', null, 3), n3: note('Anh', null, 2), n4: note('Trong năm', 'b', 1) };
});

describe('Notes: cây folder và danh sách', () => {
  it('gốc: folder trước, note sau, mới sửa trước; tiêu đề trống có chữ thay', async () => {
    show();
    await waitFor(() => expect(rows()).toEqual(['Cá nhân', 'Công việc', 'Không có tiêu đề', 'Anh', 'Bánh']));
    expect(inTree('Công việc')).toBeInTheDocument();
    expect(inTree('Họp')).toBeInTheDocument();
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
    await waitFor(() => expect(rows()).toHaveLength(5));
    await userEvent.click(screen.getByRole('radio', { name: 'Tên' }));
    expect(rows()).toEqual(['Cá nhân', 'Công việc', 'Anh', 'Bánh', 'Không có tiêu đề']);
  });

  it('dòng note hiện ngày giờ cập nhật sau tiêu đề; folder thì không', async () => {
    show();
    await waitFor(() => expect(rows()).toHaveLength(5));
    const when = formatDateTime(api.notes.n3.updatedAt);
    expect(when).toMatch(/^\d{2}\/\d{2}\/\d{4} \d{2}:\d{2}$/);
    // Tên nút vẫn là tiêu đề; ngày giờ là phần mô tả.
    expect(inList('Anh')).toHaveTextContent(`Anh${when}`);
    expect(inList('Anh')).toHaveAccessibleDescription(when);
    expect(inList('Công việc')).toHaveTextContent(/^Công việc$/);
  });

  it('Folder mới, Note mới chỉ có icon, cùng hàng với đường dẫn; nhóm sắp xếp có chữ', async () => {
    show('/notes?folder=a');
    const path = await screen.findByRole('navigation', { name: 'Đường dẫn' });
    const header = within(path.parentElement!);
    for (const name of ['Folder mới', 'Note mới']) {
      expect(header.getByRole('button', { name })).toHaveTextContent(/^$/);
    }
    await userEvent.hover(header.getByRole('button', { name: 'Note mới' }));
    expect(screen.getByRole('tooltip')).toHaveTextContent('Note mới');
    expect(screen.getByText('Sắp xếp')).toBeInTheDocument();
  });

  it('bấm folder: đổi địa chỉ, đường dẫn và danh sách; đường dẫn bấm quay lại được', async () => {
    show();
    await waitFor(() => expect(rows()).toHaveLength(5));
    await userEvent.click(inList('Công việc'));
    expect(url).toBe('/notes?folder=a');
    await userEvent.click(inTree('Năm'));
    expect(url).toBe('/notes?folder=b');
    await waitFor(() => expect(rows()).toEqual(['Họp', 'Trong năm']));
    const path = screen.getByRole('navigation', { name: 'Đường dẫn' });
    expect(path).toHaveTextContent('Notes/Công việc/Năm');
    await userEvent.click(within(path).getByRole('button', { name: 'Công việc' }));
    expect(url).toBe('/notes?folder=a');
  });

  it('thu gọn nhánh trên cây', async () => {
    show();
    await waitFor(() => expect(inTree('Năm')).toBeInTheDocument());
    await userEvent.click(within(tree()).getByRole('button', { name: 'Đóng nhánh Công việc' }));
    expect(within(tree()).queryByRole('button', { name: 'Năm' })).not.toBeInTheDocument();
  });

  it('cấp 3 không có nút Folder mới', async () => {
    show('/notes?folder=c');
    await waitFor(() => expect(screen.getByRole('navigation', { name: 'Đường dẫn' })).toHaveTextContent('Họp'));
    expect(screen.queryByRole('button', { name: 'Folder mới' })).not.toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: 'Note mới' }).length).toBeGreaterThan(0);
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
    await waitFor(() => expect(list()).toBeInTheDocument());
    await userEvent.click(screen.getAllByRole('button', { name: 'Note mới' })[0]);
    await waitFor(() => expect(url).toMatch(/^\/notes\?folder=d&note=.+/));
    expect(Object.values(api.notes).filter((n) => n.folderId === 'd')).toHaveLength(1);
  });

  it('đổi tên folder và note ngay trên dòng; Esc thì bỏ', async () => {
    show();
    await waitFor(() => expect(rows()).toHaveLength(5));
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
    await waitFor(() => expect(rows()).toHaveLength(5));
    fireEvent.contextMenu(inList('Bánh'));
    expect(screen.getByRole('menuitem', { name: 'Đổi tên' })).toBeInTheDocument();
  });

  it('xóa folder: nêu đúng số bị xóa theo; đang xem bên trong thì về folder cha', async () => {
    show('/notes?folder=a&note=n4');
    await waitFor(() => expect(rows()).toEqual(['Năm']));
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
    await waitFor(() => expect(rows()).toHaveLength(5));
    await menuOf('Công việc', 'Xóa');
    await userEvent.click(await screen.findByRole('button', { name: 'Hủy' }));
    expect(api.noteFolders).toHaveLength(4);
    await menuOf('Công việc', 'Xóa');
    await userEvent.click(await screen.findByRole('button', { name: 'Xóa' }));
    await waitFor(() => expect(rows()).toHaveLength(4));
    expect(messages()).toEqual([]);
  });

  it('xóa note đang mở thì đóng trình soạn', async () => {
    show('/notes?note=n1');
    await waitFor(() => expect(rows()).toHaveLength(5));
    await menuOf('Bánh', 'Xóa');
    expect(await screen.findByRole('dialog')).toHaveTextContent('“Bánh” sẽ bị xóa. Không hoàn tác được.');
    await userEvent.click(screen.getByRole('button', { name: 'Xóa' }));
    await waitFor(() => expect(url).toBe('/notes'));
    expect(api.notes.n1).toBeUndefined();
    expect(messages()).toEqual([]);
  });

  it('Chuyển tới…: đích không hợp lệ bị khóa', async () => {
    show();
    await waitFor(() => expect(rows()).toHaveLength(5));
    await menuOf('Công việc', 'Chuyển tới…');
    const dialog = await screen.findByRole('dialog');
    const target = (name: string) => within(dialog).getByRole('radio', { name });
    // Đang ở gốc; không vào chính nó, con nó, hay làm quá 3 cấp (cao 3 + sâu 1).
    for (const name of ['Notes', 'Công việc', 'Năm', 'Họp', 'Cá nhân']) expect(target(name)).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Chuyển' })).toBeDisabled();
  });

  it('Chuyển tới…: chuyển note sang folder khác', async () => {
    show();
    await waitFor(() => expect(rows()).toHaveLength(5));
    await menuOf('Bánh', 'Chuyển tới…');
    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByRole('radio', { name: 'Notes' })).toBeDisabled();
    await userEvent.click(within(dialog).getByRole('radio', { name: 'Năm' }));
    await userEvent.click(screen.getByRole('button', { name: 'Chuyển' }));
    await waitFor(() => expect(api.notes.n1.folderId).toBe('b'));
    await waitFor(() => expect(rows()).not.toContain('Bánh'));
  });

  it('kéo note thả lên folder trên cây; kéo folder vào con của nó thì không nhận', async () => {
    show();
    await waitFor(() => expect(rows()).toHaveLength(5));
    const data = new Map<string, string>();
    const dataTransfer = { setData: (type: string, value: string) => data.set(type, value), getData: (type: string) => data.get(type) ?? '' };

    fireEvent.dragStart(inList('Công việc'), { dataTransfer });
    // `fireEvent` trả `false` khi đích gọi `preventDefault`, tức là nhận thả.
    expect(fireEvent.dragOver(inTree('Năm'), { dataTransfer })).toBe(true);
    fireEvent.dragEnd(inList('Công việc'), { dataTransfer });

    fireEvent.dragStart(inList('Bánh'), { dataTransfer });
    expect(fireEvent.dragOver(inTree('Cá nhân'), { dataTransfer })).toBe(false);
    fireEvent.drop(inTree('Cá nhân'), { dataTransfer });
    await waitFor(() => expect(api.notes.n1.folderId).toBe('d'));
  });
});
