import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useMemo } from 'react';
import { MemoryRouter } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { resetStore, type FakeApi } from '../../../test/api';
import { buildTree } from '../domain/tree';
import { useData } from '../store/data';
import { clearDrafts, useDrafts } from '../store/drafts';
import { recordNotices } from '../../../test/notices';
import { DetailPanel } from './DetailPanel';

const TASK = 's1-p1-e1-t3';
const LEAF = `${TASK}-u1`;
let api: FakeApi;

function Panel() {
  const items = useData((s) => s.items);
  const tree = useMemo(() => buildTree(items), [items]);
  return <DetailPanel tree={tree} />;
}
const show = (id = LEAF) =>
  render(
    <MemoryRouter initialEntries={[`/projects/list?item=${id}`]}>
      <Panel />
    </MemoryRouter>,
  );
const nameBox = () => screen.getByRole('textbox', { name: 'Tên' });
const descriptionBox = () => screen.getByRole('textbox', { name: 'Mô tả' });
const save = () => screen.getByRole('button', { name: 'Lưu' });
const stored = () => useData.getState().items[LEAF];
const original = () => api.items[LEAF].name;
const question = () => screen.queryByRole('dialog', { name: 'Lưu thay đổi?' });
const typeName = async (text = ' mới') => userEvent.type(nameBox(), text);
const unload = () => {
  const event = new Event('beforeunload', { cancelable: true });
  window.dispatchEvent(event);
  return event.defaultPrevented;
};

beforeEach(() => {
  clearDrafts();
  api = resetStore();
});

describe('Save tên và mô tả', () => {
  it('gõ chữ chưa đổi dữ liệu; Save chỉ bật khi có thay đổi', async () => {
    show();
    expect(save()).toBeDisabled();
    await typeName();
    expect(stored().name).toBe(original());
    expect(api.sent).toEqual([]);
    expect(save()).toBeEnabled();
    await userEvent.clear(nameBox());
    await userEvent.type(nameBox(), original());
    expect(save()).toBeDisabled();
  });

  it('bấm Lưu gửi ngay cả tên và mô tả', async () => {
    show();
    await typeName();
    await userEvent.type(descriptionBox(), 'Ghi chú');
    await userEvent.click(save());
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(api.sent).toEqual([
      [{ op: 'patch', id: LEAF, fields: { name: `${original()} mới`, description: 'Ghi chú' } }],
    ]);
    expect(stored().description).toBe('Ghi chú');
    expect(unload()).toBe(false);
  });

  it('lưu lỗi thì giữ chữ đã gõ, báo và cho Thử lại', async () => {
    show();
    const name = original();
    api.failWrites = true;
    await typeName();
    await userEvent.click(save());
    expect(await screen.findByText('Chưa lưu được')).toBeInTheDocument();
    expect(nameBox()).toHaveValue(`${name} mới`);
    expect(stored().name).toBe(name);
    api.failWrites = false;
    await userEvent.click(screen.getByRole('button', { name: 'Thử lại' }));
    await waitFor(() => expect(screen.queryByText('Chưa lưu được')).not.toBeInTheDocument());
    expect(stored().name).toBe(`${name} mới`);
    expect(api.sent).toHaveLength(2);
  });

  it('đổi trạng thái vẫn tự lưu, không cần Save, không mất chữ đang gõ', async () => {
    show();
    await typeName();
    await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Trạng thái' }), 'pending');
    expect(stored().status).toBe('pending');
    expect(nameBox()).toHaveValue(`${original()} mới`);
  });

  it('còn chữ chưa lưu thì đóng tab bị cảnh báo', async () => {
    show();
    await typeName();
    expect(unload()).toBe(true);
  });
});

describe('rời bảng khi chưa Save', () => {
  const close = () => userEvent.click(screen.getByRole('button', { name: 'Đóng' }));
  const answer = (name: string) => userEvent.click(within(question()!).getByRole('button', { name }));

  it('không đổi gì thì đóng ngay', async () => {
    show();
    await close();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('hỏi Lưu, Bỏ hay Ở lại; Ở lại thì giữ bảng và chữ', async () => {
    show();
    await typeName();
    await close();
    expect(within(question()!).getAllByRole('button').map((b) => b.textContent)).toEqual(['Ở lại', 'Bỏ', 'Lưu']);
    await answer('Ở lại');
    expect(question()).not.toBeInTheDocument();
    expect(nameBox()).toHaveValue(`${original()} mới`);
  });

  it('Bỏ thì đóng và không lưu', async () => {
    show();
    await typeName();
    await close();
    await answer('Bỏ');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(api.sent).toEqual([]);
    expect(unload()).toBe(false);
  });

  it('Lưu thì gửi rồi đóng', async () => {
    show();
    await typeName();
    await close();
    await answer('Lưu');
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(stored().name).toContain('mới');
  });

  it('chuyển sang mục khác cũng hỏi', async () => {
    show(TASK);
    await typeName();
    await userEvent.click(screen.getByRole('button', { name: new RegExp(api.items[LEAF].name) }));
    expect(question()).toBeInTheDocument();
    await answer('Bỏ');
    expect(nameBox()).toHaveValue(api.items[LEAF].name);
  });

  it('bảng bị đóng từ ngoài (nút Back) thì chữ đang gõ vẫn còn khi mở lại', async () => {
    const view = show();
    await typeName();
    act(() => view.unmount());
    show();
    expect(nameBox()).toHaveValue(`${original()} mới`);
  });
});

describe('tên không được trống', () => {
  const warning = () => screen.queryByText('Tên không được để trống.');

  it.each(['', '   '])('tên %j: khóa Save, báo ở ô tên, kể cả khi mô tả đã đổi', async (text) => {
    show();
    expect(warning()).not.toBeInTheDocument();
    await userEvent.type(descriptionBox(), 'Ghi chú');
    await userEvent.clear(nameBox());
    if (text) await userEvent.type(nameBox(), text);
    expect(save()).toBeDisabled();
    expect(nameBox()).toBeInvalid();
    expect(nameBox()).toHaveAccessibleDescription('Tên không được để trống.');
    expect(screen.getByRole('button', { name: 'Hoàn lại' })).toBeEnabled();
  });

  it('gõ lại tên thì hết báo và Save được', async () => {
    show();
    await userEvent.clear(nameBox());
    await userEvent.type(nameBox(), 'Tên khác');
    expect(warning()).not.toBeInTheDocument();
    expect(nameBox()).toBeValid();
    expect(save()).toBeEnabled();
  });

  it('rời bảng rồi chọn Lưu: không gửi gì, ở lại bảng', async () => {
    show();
    const name = original();
    await userEvent.clear(nameBox());
    await userEvent.click(screen.getByRole('button', { name: 'Đóng' }));
    await userEvent.click(within(question()!).getByRole('button', { name: 'Lưu' }));
    expect(question()).not.toBeInTheDocument();
    expect(nameBox()).toHaveValue('');
    expect(warning()).toBeInTheDocument();
    expect(api.sent).toEqual([]);
    expect(stored().name).toBe(name);
  });
});

describe('hàng nút ở đáy bảng', () => {
  const button = (name: string) => screen.getByRole('button', { name });

  it('Save, Reset bên trái, Xóa bên phải, cùng một hàng', () => {
    show();
    const row = button('Xóa').parentElement!;
    expect(within(row).getAllByRole('button').map((b) => b.textContent)).toEqual(['Lưu', 'Hoàn lại', 'Xóa']);
    expect(button('Xóa').className).toContain('ml-auto');
  });

  it('Reset trả tên và mô tả về bản đã lưu, không gửi gì', async () => {
    show();
    expect(button('Hoàn lại')).toBeDisabled();
    await typeName();
    await userEvent.type(descriptionBox(), ' thêm');
    await userEvent.click(button('Hoàn lại'));
    expect(nameBox()).toHaveValue(original());
    expect(descriptionBox()).toHaveValue(api.items[LEAF].description);
    expect(save()).toBeDisabled();
    expect(button('Hoàn lại')).toBeDisabled();
    expect(api.sent).toEqual([]);
    expect(unload()).toBe(false);
  });
});

describe('thanh trên và thanh dưới của bảng', () => {
  const button = (name: string) => screen.getByRole('button', { name });
  /** Class của nút sau khi bỏ phần màu và vị trí. */
  const shape = (name: string) =>
    button(name)
      .className.split(' ')
      .filter((c) => c && !/bg-|opacity-90|^ml-auto$|^border-|^text-(ink|inverse|selected-ink)$|^aria-pressed:/.test(c))
      .sort();

  it('Save, Reset, Xóa cùng kích thước và kiểu, chỉ khác màu', () => {
    show();
    expect(shape('Hoàn lại')).toEqual(shape('Lưu'));
    expect(shape('Xóa')).toEqual(shape('Lưu'));
    // Bề rộng cố định: trên cảm ứng, quy tắc vùng chạm của Button ghi đè mọi min-width.
    expect(shape('Lưu')).toContain('w-24');
    for (const name of ['Lưu', 'Hoàn lại', 'Xóa']) expect(button(name).querySelector('svg')).not.toBeNull();
    expect(button('Lưu').className).toContain('bg-primary');
    expect(button('Hoàn lại').className).toContain('border-line-strong');
    expect(button('Xóa').className).toContain('bg-danger');
  });

  it('thanh trên và thanh dưới có nền riêng, phần nội dung thì không', () => {
    show();
    expect(button('Đóng').closest('header')!.className).toContain('bg-bar');
    expect(button('Xóa').parentElement!.className).toContain('bg-bar');
    expect(nameBox().closest('.bg-bar')).toBeNull();
  });
});

describe('Save thì đóng bảng và báo kết quả', () => {
  const shown = recordNotices();
  const gone = () => waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());

  it('thành công: đóng bảng, báo tên mới', async () => {
    show();
    await typeName();
    await userEvent.click(save());
    await gone();
    expect(shown).toEqual([`Đã cập nhật “${original()} mới”`]);
  });

  it('lỗi: bảng ở lại, không báo thành công; Thử lại được thì đóng', async () => {
    show();
    api.failWrites = true;
    await typeName();
    await userEvent.click(save());
    expect(await screen.findByText('Chưa lưu được')).toBeInTheDocument();
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(shown).toEqual([]);
    api.failWrites = false;
    await userEvent.click(screen.getByRole('button', { name: 'Thử lại' }));
    await gone();
    expect(shown).toEqual([expect.stringContaining('Đã cập nhật')]);
  });

  it('chọn Lưu trong hộp hỏi cũng báo kết quả', async () => {
    show();
    await typeName();
    await userEvent.click(screen.getByRole('button', { name: 'Đóng' }));
    await userEvent.click(within(question()!).getByRole('button', { name: 'Lưu' }));
    await gone();
    expect(shown).toEqual([expect.stringContaining('Đã cập nhật')]);
  });

  it('còn chữ gõ thêm trong lúc lưu thì bảng ở lại', async () => {
    show();
    await typeName();
    const real = globalThis.fetch;
    let release!: () => void;
    const gate = new Promise<void>((resolve) => (release = resolve));
    vi.stubGlobal('fetch', async (url: string, init?: RequestInit) => {
      if (url === '/api/changes') await gate;
      return real(url, init);
    });
    await userEvent.click(save());
    act(() => useDrafts.getState().edit(LEAF, 'name', 'Gõ tiếp'));
    await act(async () => release());
    await waitFor(() => expect(stored().name).toContain('mới'));
    expect(nameBox()).toHaveValue('Gõ tiếp');
    expect(shown).toEqual([]);
  });

  it('Reset không đóng bảng, không báo', async () => {
    show();
    await typeName();
    await userEvent.click(screen.getByRole('button', { name: 'Hoàn lại' }));
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(shown).toEqual([]);
  });
});

describe('Người phụ trách', () => {
  const box = () => screen.getByRole('textbox', { name: 'Người phụ trách' });

  it('nằm ngay dưới Tên, tối đa 100 ký tự; mục chưa ghi thì ô trống', () => {
    show();
    expect(box()).toHaveValue('');
    expect(box()).toHaveAttribute('maxlength', '100');
    const boxes = screen.getAllByRole('textbox');
    expect(boxes.indexOf(box())).toBe(boxes.indexOf(nameBox()) + 1);
  });

  it('mục cha cũng có ô Assignee', () => {
    show(TASK);
    expect(box()).toBeInTheDocument();
  });

  it('gõ chưa lưu; Save gửi giá trị đã bỏ khoảng trắng đầu cuối', async () => {
    show();
    await userEvent.type(box(), '  An Nguyễn ');
    expect(api.sent).toEqual([]);
    await userEvent.click(save());
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(api.sent).toEqual([[{ op: 'patch', id: LEAF, fields: { assignee: 'An Nguyễn' } }]]);
    expect(stored().assignee).toBe('An Nguyễn');
    expect(unload()).toBe(false);
  });

  it('chỉ gõ khoảng trắng thì Save vẫn khóa', async () => {
    show();
    await userEvent.type(box(), '   ');
    expect(save()).toBeDisabled();
  });

  it('xóa trắng người đang có thì lưu chuỗi rỗng', async () => {
    useData.setState((s) => ({ items: { ...s.items, [LEAF]: { ...s.items[LEAF], assignee: 'An' } } }));
    show();
    expect(box()).toHaveValue('An');
    await userEvent.clear(box());
    await userEvent.click(save());
    await waitFor(() => expect(api.sent).toEqual([[{ op: 'patch', id: LEAF, fields: { assignee: '' } }]]));
  });

  it('Reset trả giá trị cũ', async () => {
    show();
    await userEvent.type(box(), 'An');
    await userEvent.click(screen.getByRole('button', { name: 'Hoàn lại' }));
    expect(box()).toHaveValue('');
  });

  it('đóng bảng khi chưa lưu thì hỏi', async () => {
    show();
    await userEvent.type(box(), 'An');
    await userEvent.click(screen.getByRole('button', { name: 'Đóng' }));
    expect(question()).toBeInTheDocument();
    expect(within(question()!).getByText('Thông tin đã sửa nhưng chưa lưu.')).toBeInTheDocument();
  });
});
