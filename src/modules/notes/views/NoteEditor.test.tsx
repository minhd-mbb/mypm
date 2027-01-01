import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router';
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { recordNotices } from '../../../test/notices';
import { resetStore, type FakeApi } from '../../../test/api';
import type { RichDoc } from '../domain/content';
import NotesModule from '../NotesModule';
import { useNotes } from '../store/notes';

// Vùng vẽ biểu đồ cần bố cục thật, kiểm riêng ở `DiagramCanvas.test.tsx`.
vi.mock('../components/diagram/DiagramCanvas', () => ({ default: () => null }));

let api: FakeApi;
let url = '';
function Probe() {
  url = useLocation().search;
  return null;
}
const text = (value: string): RichDoc => ({ type: 'doc', content: [{ type: 'paragraph', content: [{ type: 'text', text: value }] }] });
const note = (title: string) => ({ title, content: text(`Nội dung ${title}`), folderId: null, version: 1, updatedAt: '2026-12-15T00:00:00.000Z' });
const show = async (start = '/notes?note=n1') => {
  render(
    <MemoryRouter initialEntries={[start]}>
      <Routes>
        <Route path="/notes/*" element={<NotesModule />} />
      </Routes>
      <Probe />
    </MemoryRouter>,
  );
  if (start.includes('note=')) await screen.findByRole('textbox', { name: 'Nội dung note' });
  else await screen.findByRole('button', { name: 'Một' });
};
const body = () => screen.getByRole('textbox', { name: 'Nội dung note' });
const title = () => screen.getByRole('textbox', { name: 'Tiêu đề note' });
const button = (name: string) => screen.getByRole('button', { name });

// jsdom không dựng bố cục; trình soạn hỏi vị trí khi đặt con trỏ.
beforeAll(() => {
  const rect = () => ({ top: 0, left: 0, right: 0, bottom: 0, width: 0, height: 0, x: 0, y: 0, toJSON: () => ({}) }) as DOMRect;
  Range.prototype.getBoundingClientRect = rect;
  Range.prototype.getClientRects = () => ({ length: 0, item: () => null, [Symbol.iterator]: [][Symbol.iterator] }) as DOMRectList;
  document.elementFromPoint = () => null;
});

const shown = recordNotices();

beforeEach(() => {
  api = resetStore();
  api.notes = { n1: note('Một'), n2: note('Hai') };
});

describe('giao diện trình soạn', () => {
  it('số dòng và vùng gõ nằm chung một trang giấy canh giữa', async () => {
    await show();
    const paper = body().closest('.ui-reading-content')!;
    expect(paper).toHaveClass('bg-editor');
    expect(paper.querySelector('[data-line-numbers]')).not.toBeNull();
  });

  it('thanh định dạng chia nhóm có tên; đứng trong bảng thì thêm nhóm bảng', async () => {
    await show();
    const names = () =>
      within(screen.getByRole('toolbar', { name: 'Định dạng' }))
        .getAllByRole('group')
        .map((group) => group.getAttribute('aria-label'));
    expect(names()).toEqual(['Lịch sử', 'Kiểu đoạn', 'Kiểu chữ', 'Khối', 'Chèn']);
    await userEvent.click(button('Chèn bảng'));
    await waitFor(() => expect(names()).toEqual(['Lịch sử', 'Kiểu đoạn', 'Kiểu chữ', 'Khối', 'Chèn', 'Bảng']));
  });

  it('ô địa chỉ liên kết dùng kiểu ô nhập chung', async () => {
    await show();
    await userEvent.click(button('Liên kết'));
    expect(screen.getByRole('textbox', { name: 'Địa chỉ liên kết' })).toHaveClass('ui-field');
  });
});

describe('trình soạn note', () => {
  it('mở note: hiện tiêu đề, nội dung và không tự ghi lại', async () => {
    await show();
    expect(title()).toHaveValue('Một');
    expect(body()).toHaveTextContent('Nội dung Một');
    await userEvent.click(button('Save'));
    expect(api.noteSaves).toEqual([]);
  });

  it('Chèn bảng rồi Save', async () => {
    await show();
    await userEvent.click(button('Chèn bảng'));
    expect(JSON.stringify(useNotes.getState().docs.n1.content)).toContain('"type":"table"');
    expect(body().querySelector('table')).not.toBeNull();
    // Con trỏ ở trong bảng: hiện các nút thao tác bảng.
    expect(await screen.findByRole('button', { name: 'Thêm dòng' })).toBeInTheDocument();
    await userEvent.click(button('Save'));
    await waitFor(() => expect(JSON.stringify(api.notes.n1.content)).toContain('"type":"table"'));
    expect(shown).toEqual(['Đã lưu']);
  });

  it('nút định dạng báo trạng thái đang bật', async () => {
    await show();
    expect(button('Tiêu đề 1')).toHaveAttribute('aria-pressed', 'false');
    await userEvent.click(button('Tiêu đề 1'));
    await waitFor(() => expect(button('Tiêu đề 1')).toHaveAttribute('aria-pressed', 'true'));
    expect(body().querySelector('h1')).toHaveTextContent('Nội dung Một');
  });

  it('sửa tiêu đề rồi Ctrl+S', async () => {
    await show();
    await userEvent.type(title(), ' mới');
    await userEvent.keyboard('{Control>}s{/Control}');
    await waitFor(() => expect(api.notes.n1.title).toBe('Một mới'));
    expect(within(screen.getByRole('list', { name: 'Cây folder' })).getByText('Một mới')).toBeInTheDocument();
  });

  it('toàn màn hình và Esc', async () => {
    await show();
    const frame = () => button('Save').closest('[data-fullscreen]');
    expect(frame()).toHaveAttribute('data-fullscreen', 'false');
    await userEvent.click(button('Toàn màn hình'));
    expect(frame()).toHaveAttribute('data-fullscreen', 'true');
    await userEvent.keyboard('{Escape}');
    expect(frame()).toHaveAttribute('data-fullscreen', 'false');
  });

  it('liên kết: địa chỉ không an toàn bị từ chối, thiếu giao thức thì thêm https', async () => {
    await show();
    await userEvent.click(button('Liên kết'));
    const address = screen.getByRole('textbox', { name: 'Địa chỉ liên kết' });
    await userEvent.type(address, 'javascript:alert(1)');
    await userEvent.click(button('Lưu liên kết'));
    expect(screen.getByRole('dialog')).toHaveTextContent('Chỉ nhận địa chỉ http, https hoặc mailto.');
    await userEvent.clear(address);
    await userEvent.type(address, 'example.com');
    await userEvent.click(button('Lưu liên kết'));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(JSON.stringify(useNotes.getState().docs.n1.content)).toContain('https://example.com');
  });

  it('Chèn biểu đồ rồi Save', async () => {
    await show();
    await userEvent.click(button('Chèn biểu đồ'));
    expect(await screen.findByRole('group', { name: 'Biểu đồ' })).toBeInTheDocument();
    await userEvent.click(button('Save'));
    await waitFor(() => expect(JSON.stringify(api.notes.n1.content)).toContain('"type":"diagram"'));
  });

  it('bấm tên khung thì chọn cả khối để chép, cắt', async () => {
    api.notes.n1.content = { type: 'doc', content: [{ type: 'diagram', attrs: { data: { height: 360, shapes: [], links: [], lines: [] } } }] };
    await show();
    const frame = await screen.findByRole('group', { name: 'Biểu đồ' });
    await userEvent.click(within(frame).getByRole('button', { name: 'Biểu đồ' }));
    await waitFor(() => expect(body().querySelector('.ProseMirror-selectednode')).not.toBeNull());
    expect(api.noteSaves).toEqual([]);
  });

  it('Esc trong biểu đồ chỉ thoát sửa biểu đồ, note vẫn toàn màn hình', async () => {
    api.notes.n1.content = { type: 'doc', content: [{ type: 'diagram', attrs: { data: { height: 360, shapes: [], links: [], lines: [] } } }] };
    await show();
    await userEvent.click(button('Toàn màn hình'));
    const frame = await screen.findByRole('group', { name: 'Biểu đồ' });
    await userEvent.click(within(frame).getByRole('button', { name: 'Sửa biểu đồ' }));
    expect(within(frame).queryByRole('button', { name: 'Sửa biểu đồ' })).not.toBeInTheDocument();
    await userEvent.keyboard('{Escape}');
    expect(button('Thoát toàn màn hình')).toBeInTheDocument();
    await waitFor(() => expect(within(frame).getByRole('button', { name: 'Sửa biểu đồ' })).toBeInTheDocument());
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(button('Toàn màn hình')).toBeInTheDocument());
  });

  it('có cột số dòng bên trái, thêm dòng thì thêm số', async () => {
    await show();
    const gutter = () => document.querySelector('[data-line-numbers]') as HTMLElement;
    const numbers = () => Array.from(gutter().children, (n) => n.textContent);
    expect(gutter()).toHaveAttribute('aria-hidden', 'true');
    await waitFor(() => expect(numbers()).toEqual(['1']));
    await userEvent.type(screen.getByRole('textbox', { name: 'Nội dung note' }), '{Enter}hai{Enter}ba');
    await waitFor(() => expect(numbers()).toEqual(['1', '2', '3']));
  });

  it('trong hộp liên kết vẫn bấm chuột đặt con trỏ được', async () => {
    await show();
    await userEvent.click(button('Liên kết'));
    // Thanh công cụ chặn mousedown để giữ vùng chọn; hộp thoại không được chịu chung.
    expect(fireEvent.mouseDown(screen.getByRole('textbox', { name: 'Địa chỉ liên kết' }))).toBe(true);
    expect(fireEvent.mouseDown(screen.getByRole('button', { name: 'Đậm', hidden: true }))).toBe(false);
  });

  it('toàn màn hình vẫn thấy trạng thái lưu (thanh đáy bị che)', async () => {
    await show();
    await userEvent.click(button('Toàn màn hình'));
    const frame = button('Save').closest('[data-fullscreen]') as HTMLElement;
    expect(within(frame).getByText('Saved')).toBeInTheDocument();
    await userEvent.type(title(), '!');
    expect(within(frame).getByText(/^Thay đổi chờ lưu/)).toBeInTheDocument();
    await userEvent.click(button('Thoát toàn màn hình'));
    expect(within(frame).queryByText(/^Thay đổi chờ lưu/)).not.toBeInTheDocument();
  });

  it('đã sửa ở nơi khác: cảnh báo, Tải lại thay nội dung trên màn hình', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    await show();
    api.notes.n1 = { ...api.notes.n1, content: text('Bản ở nơi khác'), version: 7 };
    await userEvent.type(title(), '!');
    await userEvent.click(button('Save'));
    const alert = await screen.findByText('Note đã được sửa hoặc xóa ở nơi khác.');
    expect(alert).toBeInTheDocument();
    await userEvent.click(button('Tải lại'));
    await waitFor(() => expect(body()).toHaveTextContent('Bản ở nơi khác'));
    expect(title()).toHaveValue('Một');
    expect(screen.queryByText('Note đã được sửa hoặc xóa ở nơi khác.')).not.toBeInTheDocument();
  });

  it('Tải lại mà note đã bị xóa thì đóng trình soạn', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    await show();
    delete api.notes.n1;
    await userEvent.type(title(), '!');
    await userEvent.click(button('Save'));
    await userEvent.click(await screen.findByRole('button', { name: 'Tải lại' }));
    await waitFor(() => expect(url).toBe(''));
  });

  it('rời note thì lưu ngay, mở note khác thấy đúng nội dung', async () => {
    await show();
    await userEvent.type(title(), ' sửa');
    expect(api.noteSaves).toEqual([]);
    await userEvent.click(within(screen.getByRole('list', { name: 'Cây folder' })).getByRole('button', { name: 'Hai' }));
    await waitFor(() => expect(api.notes.n1.title).toBe('Một sửa'));
    await waitFor(() => expect(body()).toHaveTextContent('Nội dung Hai'));
    expect(title()).toHaveValue('Hai');
  });

  it('không tải được note thì báo và cho thử lại', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    await show('/notes');
    api.failReads = true;
    await userEvent.click(within(screen.getByRole('list', { name: 'Cây folder' })).getByRole('button', { name: 'Một' }));
    const retry = await screen.findByRole('button', { name: 'Thử lại' });
    api.failReads = false;
    await act(async () => retry.click());
    await waitFor(() => expect(body()).toHaveTextContent('Nội dung Một'));
  });
});
