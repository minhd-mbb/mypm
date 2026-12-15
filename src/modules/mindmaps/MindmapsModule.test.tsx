import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MODULES } from '../../app/modules';
import { useFloatMessages } from '../../shared/lib/floatMessage';
import { resetStore, type FakeApi } from '../../test/api';
import MindmapsModule from './MindmapsModule';
import { useMaps } from './store/maps';
import { useOpenNodes } from './store/open';

let path = '';
function Probe() {
  path = useLocation().pathname;
  return null;
}
const show = (url = '/mindmaps') =>
  render(
    <MemoryRouter initialEntries={[url]}>
      <Routes>
        <Route path="mindmaps/*" element={<MindmapsModule />} />
      </Routes>
      <Probe />
    </MemoryRouter>,
  );

let api: FakeApi;
const doc = () => useMaps.getState().docs.m1;
const button = (name: string) => screen.getByRole('button', { name, hidden: true });
const input = (name = 'Tên node') => screen.queryByRole<HTMLInputElement>('textbox', { name, hidden: true });
const card = (id: string) => document.querySelector<HTMLElement>(`[data-card="${id}"]`);
const drawer = () => screen.getByRole('dialog', { name: 'Thông tin node' });
const ready = () => waitFor(() => expect(card('__root__')).not.toBeNull());

beforeEach(() => {
  api = resetStore();
  localStorage.clear();
  useOpenNodes.setState({ closed: {} });
  api.maps = {
    m1: {
      id: 'm1',
      name: 'Kế hoạch',
      version: 1,
      nodes: [
        { id: 'a', parentId: null, name: 'Đầu tư' },
        { id: 'a1', parentId: 'a', name: 'Cổ phiếu' },
        { id: 'b', parentId: null, name: 'Sức khỏe', note: 'Chạy bộ', color: 'green' },
      ],
    },
  };
  vi.stubGlobal('ResizeObserver', class { observe() {} unobserve() {} disconnect() {} });
  vi.stubGlobal('DOMMatrixReadOnly', class { m22 = 1; });
});
afterEach(() => vi.unstubAllGlobals());

describe('Free mindmap', () => {
  it('nằm trên thanh bên ngay dưới Dự án', () => {
    expect(MODULES.map((m) => m.id).slice(0, 2)).toEqual(['projects', 'mindmaps']);
    expect(MODULES[1].label).toBe('Free mindmap');
  });

  it('chưa có bản vẽ: trạng thái trống, tạo xong mở bản vẽ mới', async () => {
    api.maps = {};
    show();
    await screen.findByText('Chưa có bản vẽ nào');
    await userEvent.click(screen.getAllByRole('button', { name: 'Tạo bản vẽ' })[0]);
    await waitFor(() => expect(path).toMatch(/^\/mindmaps\/n-/));
    await ready();
    expect(within(card('__root__')!).getByText('Bản vẽ mới')).toBeInTheDocument();
  });

  it('/mindmaps mở bản vẽ sửa gần nhất', async () => {
    show();
    await waitFor(() => expect(path).toBe('/mindmaps/m1'));
    await ready();
    expect(card('a1')).not.toBeNull();
  });

  it('mã bản vẽ lạ thì báo không tìm thấy', async () => {
    show('/mindmaps/khong-co');
    await screen.findByText('Trang không tồn tại');
  });

  it('đổi tên ở node gốc đổi cả danh sách', async () => {
    show('/mindmaps/m1');
    await ready();
    fireEvent.click(button('Sửa tên Kế hoạch'));
    await userEvent.clear(input()!);
    await userEvent.type(input()!, 'Năm mới{Enter}');
    expect(doc().name).toBe('Năm mới');
    expect(await screen.findByRole('link', { name: 'Năm mới' })).toBeInTheDocument();
  });

  it('đổi tên ở danh sách đổi cả node gốc', async () => {
    show('/mindmaps/m1');
    await ready();
    await userEvent.click(button('Đổi tên bản vẽ Kế hoạch'));
    const field = input('Tên bản vẽ')!;
    await userEvent.clear(field);
    await userEvent.type(field, 'Việc nhà{Enter}');
    expect(within(card('__root__')!).getByText('Việc nhà')).toBeInTheDocument();
  });

  it('xóa bản vẽ phải xác nhận', async () => {
    show('/mindmaps/m1');
    await ready();
    await userEvent.click(button('Xóa bản vẽ Kế hoạch'));
    const dialog = screen.getByRole('dialog', { name: 'Xóa bản vẽ?' });
    expect(api.maps.m1).toBeDefined();
    await userEvent.click(within(dialog).getByRole('button', { name: 'Xóa' }));
    await waitFor(() => expect(api.maps.m1).toBeUndefined());
    await screen.findByText('Chưa có bản vẽ nào');
  });

  it('+ thêm node "Ý mới", ô tên mở sẵn và chưa gọi API', async () => {
    show('/mindmaps/m1');
    await ready();
    fireEvent.click(button('Thêm node vào Đầu tư'));
    const added = doc().nodes.at(-1)!;
    expect(added).toMatchObject({ parentId: 'a', name: 'Ý mới' });
    await waitFor(() => expect(input()).toHaveFocus());
    expect(api.mapSaves).toEqual([]);
  });

  it('thêm từ node gốc thì node ở cấp đầu; đủ 500 node thì báo', async () => {
    api.maps.m1.nodes = Array.from({ length: 500 }, (_, i) => ({ id: `n${i}`, parentId: i ? 'n0' : null, name: `${i}` }));
    useOpenNodes.setState({ closed: { 'm1:n0': true } });
    show('/mindmaps/m1');
    await ready();
    fireEvent.click(button('Thêm node vào Kế hoạch'));
    expect(doc().nodes).toHaveLength(500);
    expect(useFloatMessages.getState().items.at(-1)).toMatchObject({ content: 'Bản vẽ đã đủ 500 node.', highlight: 'warning' });
  });

  it('bấm node đóng mở nhánh và nhớ trong trình duyệt; "Mở đến" đặt cấp', async () => {
    show('/mindmaps/m1');
    await ready();
    fireEvent.click(button('Đóng nhánh Đầu tư'));
    await waitFor(() => expect(card('a1')).toBeNull());
    expect(localStorage.getItem('mypm-mindmaps-open')).toContain('m1:a');
    await userEvent.click(button('Tất cả'));
    await waitFor(() => expect(card('a1')).not.toBeNull());
    await userEvent.click(button('1'));
    await waitFor(() => expect(card('a1')).toBeNull());
    expect(button('1')).toHaveAttribute('aria-pressed', 'true');
  });

  it('tìm node không phân biệt dấu rồi chọn', async () => {
    useOpenNodes.setState({ closed: { 'm1:a': true } });
    show('/mindmaps/m1');
    await ready();
    await userEvent.type(screen.getByRole('combobox', { name: 'Tìm node' }), 'co phieu{Enter}');
    await waitFor(() => expect(card('a1')).toHaveAttribute('data-selected', 'true'));
  });

  it('bảng node: sửa tên, ghi chú, màu áp dụng ngay; không có nút Save', async () => {
    show('/mindmaps/m1');
    await ready();
    fireEvent.click(button('Mở chi tiết Đầu tư'));
    const panel = within(drawer());
    await userEvent.type(panel.getByRole('textbox', { name: 'Tên' }), ' 2027');
    await userEvent.type(panel.getByRole('textbox', { name: 'Ghi chú' }), 'Xem quỹ');
    await userEvent.click(panel.getByRole('radio', { name: 'Đỏ' }));
    expect(doc().nodes[0]).toMatchObject({ name: 'Đầu tư 2027', note: 'Xem quỹ', color: 'red' });
    expect(panel.queryByRole('button', { name: /save|lưu/i })).toBeNull();
  });

  it('tên để trống khi rời ô thì giữ tên cũ', async () => {
    show('/mindmaps/m1');
    await ready();
    fireEvent.click(button('Mở chi tiết Đầu tư'));
    const field = within(drawer()).getByRole<HTMLInputElement>('textbox', { name: 'Tên' });
    await userEvent.clear(field);
    await userEvent.tab();
    expect(field.value).toBe('Đầu tư');
    expect(doc().nodes[0].name).toBe('Đầu tư');
  });

  it('node có ghi chú hiện icon và viền theo màu', async () => {
    show('/mindmaps/m1');
    await ready();
    expect(within(card('b')!).getByRole('img', { name: 'Có ghi chú', hidden: true })).toBeInTheDocument();
    expect(card('b')!.className).toContain('border-mind-green');
  });

  it('xóa node xóa cả nhánh; Hoàn tác trả đúng thứ tự', async () => {
    show('/mindmaps/m1');
    await ready();
    const before = doc().nodes;
    fireEvent.click(button('Mở chi tiết Đầu tư'));
    await userEvent.click(within(drawer()).getByRole('button', { name: 'Xóa' }));
    expect(doc().nodes.map((n) => n.id)).toEqual(['b']);
    await userEvent.click(screen.getByRole('button', { name: 'Hoàn tác' }));
    expect(doc().nodes).toEqual(before);
  });

  it('server đã đổi: báo và cho tải lại', async () => {
    show('/mindmaps/m1');
    await ready();
    api.maps.m1 = { ...api.maps.m1, name: 'Bản ở máy khác', version: 5 };
    fireEvent.click(button('Thêm node vào Đầu tư'));
    await act(async () => void (await useMaps.getState().flushAll()));
    await userEvent.click(await screen.findByRole('button', { name: 'Tải lại' }));
    await waitFor(() => expect(doc().name).toBe('Bản ở máy khác'));
  });

  it('bản vẽ đã bị xóa ở nơi khác: tải lại thì báo không tìm thấy', async () => {
    show('/mindmaps/m1');
    await ready();
    delete api.maps.m1;
    fireEvent.click(button('Thêm node vào Đầu tư'));
    await act(async () => void (await useMaps.getState().flushAll()));
    await userEvent.click(await screen.findByRole('button', { name: 'Tải lại' }));
    expect(await screen.findByText('Trang không tồn tại')).toBeInTheDocument();
  });

  it('rời bản vẽ thì lưu ngay', async () => {
    const { unmount } = show('/mindmaps/m1');
    await ready();
    fireEvent.click(button('Thêm node vào Đầu tư'));
    unmount();
    await waitFor(() => expect(api.mapSaves).toEqual(['m1']));
  });
});
