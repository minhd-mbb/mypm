import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type { Link } from '../../domain/diagram';
import { LinkActions } from './ObjectActions';
import { TextEdit } from './TextEdit';

const link: Link = { id: 'l1', from: { shape: 'a', point: 'right' }, to: { shape: 'b', point: 'left' }, ends: 'end', color: null, label: '' };
const button = (name: string) => screen.getByRole('button', { name });

describe('bảng của đường nối', () => {
  it('bốn kiểu đầu, kiểu đang dùng được đánh dấu; chọn kiểu, màu, xóa', async () => {
    const onPatch = vi.fn();
    const onRemove = vi.fn();
    render(<LinkActions link={link} onPatch={onPatch} onRemove={onRemove} />);
    const kinds = ['Đường thẳng', 'Mũi tên phải', 'Mũi tên trái', 'Hai đầu'];
    expect(kinds.map((name) => button(name).getAttribute('aria-pressed'))).toEqual(['false', 'true', 'false', 'false']);
    for (const name of kinds) await userEvent.click(button(name));
    expect(onPatch.mock.calls.map(([patch]) => patch.ends)).toEqual(['none', 'end', 'start', 'both']);

    await userEvent.click(button('Màu đường'));
    await userEvent.click(screen.getByRole('radio', { name: 'Xanh lá' }));
    expect(onPatch).toHaveBeenLastCalledWith({ color: 'green' });

    await userEvent.click(button('Xóa'));
    expect(onRemove).toHaveBeenCalledTimes(1);
  });
});

describe('ô gõ chữ trong biểu đồ', () => {
  const box = () => screen.getByRole('textbox', { name: 'Nhãn' });

  it('Enter hoặc rời ô thì ghi, Esc thì bỏ; mỗi lần chỉ báo một lần', async () => {
    const onDone = vi.fn();
    const { unmount } = render(<TextEdit label="Nhãn" value="cũ" onDone={onDone} />);
    expect(box()).toHaveFocus();
    await userEvent.clear(box());
    await userEvent.type(box(), 'mới{Enter}');
    expect(onDone.mock.calls).toEqual([['mới']]);
    unmount();

    onDone.mockClear();
    const second = render(<TextEdit label="Nhãn" value="cũ" onDone={onDone} />);
    await userEvent.type(box(), 'x{Escape}');
    expect(onDone.mock.calls).toEqual([[null]]);
    second.unmount();

    onDone.mockClear();
    render(<TextEdit label="Nhãn" value="cũ" onDone={onDone} />);
    await userEvent.tab();
    expect(onDone.mock.calls).toEqual([['cũ']]);
  });

  // Ba đường này không làm ô mất focus: chữ phải được ghi trước khi nơi nghe trên `window` (bộ lưu, router) chạy.
  it.each([
    ['Ctrl+S', () => fireEvent.keyDown(box(), { key: 's', ctrlKey: true }), 'keydown'],
    ['Cmd+S', () => fireEvent.keyDown(box(), { key: 's', metaKey: true }), 'keydown'],
    ['đóng hoặc tải lại trang', () => fireEvent(window, new Event('beforeunload')), 'beforeunload'],
    ['lùi, tiến trang', () => fireEvent(window, new PopStateEvent('popstate')), 'popstate'],
  ] as const)('%s khi đang gõ thì ghi trước khi nơi nghe trên window chạy', async (_, act, type) => {
    const onDone = vi.fn();
    const seen: number[] = [];
    // Đăng ký trước khi ô hiện ra, như bộ lưu và router.
    const listener = () => seen.push(onDone.mock.calls.length);
    window.addEventListener(type, listener);
    render(<TextEdit label="Nhãn" value="cũ" onDone={onDone} />);
    await userEvent.type(box(), 'mới', { initialSelectionStart: 0, initialSelectionEnd: 2 });
    act();
    window.removeEventListener(type, listener);
    expect(seen.at(-1)).toBe(1);
    expect(onDone.mock.calls).toEqual([['mới']]);
  });

  it('ô đã đóng thì không còn nghe sự kiện trang', () => {
    const onDone = vi.fn();
    render(<TextEdit label="Nhãn" value="cũ" onDone={onDone} />).unmount();
    fireEvent(window, new Event('beforeunload'));
    expect(onDone).not.toHaveBeenCalled();
  });

  it('nhiều dòng thì Shift+Enter xuống dòng; không quá 200 ký tự', async () => {
    const onDone = vi.fn();
    render(<TextEdit label="Nhãn" value="a" multiline onDone={onDone} />);
    expect(box()).toHaveAttribute('maxlength', '200');
    await userEvent.type(box(), '{Shift>}{Enter}{/Shift}b{Enter}');
    expect(onDone.mock.calls).toEqual([['a\nb']]);
  });
});
