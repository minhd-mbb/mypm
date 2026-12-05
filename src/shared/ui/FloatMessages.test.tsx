import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { floatMessage, useFloatMessages, type FloatMessageOptions } from '../lib/floatMessage';
import { Dialog } from './Dialog';
import { FloatMessages } from './FloatMessages';

beforeEach(() => vi.useFakeTimers());
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

const show = (options: FloatMessageOptions) => {
  let id = 0;
  act(() => {
    id = floatMessage.show(options);
  });
  return id;
};
const wait = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms));
/** Thẻ thông báo đang hiện, theo nội dung (Radix còn một bản chữ ẩn để đọc màn hình). */
const card = (text: string) =>
  screen.queryAllByText(text).map((node) => node.closest<HTMLElement>('li[data-float]')).find(Boolean) ?? null;
const closeButtons = () => screen.queryAllByRole('button', { name: 'Đóng thông báo' });
const visual = (...texts: string[]) =>
  [...texts].sort((a, b) => Number(card(a)!.style.order) - Number(card(b)!.style.order));

describe('float message', () => {
  it('hiện nội dung, có nút đóng; bấm thì mất', async () => {
    render(<FloatMessages />);
    show({ content: 'Đã dời mục' });
    expect(card('Đã dời mục')).toBeInTheDocument();
    fireEvent.click(closeButtons()[0]);
    await wait(300);
    expect(card('Đã dời mục')).toBeNull();
  });

  it('mặc định tự đóng sau đúng 10 giây', async () => {
    render(<FloatMessages />);
    show({ content: 'Xong' });
    await wait(9999);
    expect(card('Xong')).toBeInTheDocument();
    await wait(301);
    expect(card('Xong')).toBeNull();
  });

  it('timeout tính bằng giây', async () => {
    render(<FloatMessages />);
    show({ content: 'Xong', timeout: 5 });
    await wait(4999);
    expect(card('Xong')).toBeInTheDocument();
    await wait(301);
    expect(card('Xong')).toBeNull();
  });

  it('trỏ vào thì dừng đếm giờ', async () => {
    render(<FloatMessages />);
    show({ content: 'Xong', timeout: 5 });
    fireEvent.pointerMove(card('Xong')!);
    await wait(60000);
    expect(card('Xong')).toBeInTheDocument();
  });

  it('closeButton = false thì không có nút đóng', () => {
    render(<FloatMessages />);
    show({ content: 'Xong', closeButton: false });
    expect(closeButtons()).toHaveLength(0);
  });

  it('order lớn đứng trên; bằng nhau thì cái mới đứng trên', () => {
    render(<FloatMessages />);
    show({ content: 'Vừa A', order: 5 });
    show({ content: 'Cao', order: 9 });
    show({ content: 'Vừa B', order: 5 });
    show({ content: 'Thấp', order: 1 });
    expect(visual('Vừa A', 'Cao', 'Vừa B', 'Thấp')).toEqual(['Cao', 'Vừa B', 'Vừa A', 'Thấp']);
  });

  it('mỗi vị trí một danh sách riêng, mặc định góc phải trên', () => {
    render(<FloatMessages />);
    show({ content: 'Một' });
    show({ content: 'Hai', location: 'bottom-right' });
    show({ content: 'Ba', location: 'top-center' });
    const places = ['Một', 'Hai', 'Ba'].map((text) => card(text)!.closest('ol')!.dataset.location);
    expect(places).toEqual(['top-right', 'bottom-right', 'top-center']);
  });

  it('highlight có chữ cho trình đọc màn hình, không chỉ màu; mặc định không có', () => {
    render(<FloatMessages />);
    show({ content: 'Thường' });
    show({ content: 'Hỏng', highlight: 'error' });
    expect(card('Hỏng')).toHaveTextContent('Lỗi:');
    expect(card('Hỏng')).toHaveClass('float-error');
    expect(card('Thường')!.className).not.toMatch(/float-(success|warning|error|info)/);
  });

  it('nền frosted mặc định 30, đổi được', () => {
    render(<FloatMessages />);
    show({ content: 'Một' });
    show({ content: 'Hai', frosted: 80 });
    expect(card('Một')!.style.getPropertyValue('--frost-opacity')).toBe('30%');
    expect(card('Hai')!.style.getPropertyValue('--frost-opacity')).toBe('80%');
  });

  it('dismissCategory chỉ đóng nhóm đó; dismiss id lạ không sao', async () => {
    render(<FloatMessages />);
    show({ content: 'Mặc định' });
    show({ content: 'Của check-in', category: 'checkin' });
    act(() => {
      floatMessage.dismissCategory('checkin');
      floatMessage.dismiss(9999);
    });
    await wait(300);
    expect(card('Của check-in')).toBeNull();
    expect(card('Mặc định')).toBeInTheDocument();
  });

  it('startEvent load chờ trang tải xong', () => {
    vi.spyOn(document, 'readyState', 'get').mockReturnValue('loading');
    render(<FloatMessages />);
    show({ content: 'Sau khi tải', startEvent: 'load' });
    expect(card('Sau khi tải')).toBeNull();
    act(() => void window.dispatchEvent(new Event('load')));
    expect(card('Sau khi tải')).toBeInTheDocument();
  });

  it('startEvent load: trang đã tải thì hiện ngay', () => {
    render(<FloatMessages />);
    show({ content: 'Ngay', startEvent: 'load' });
    expect(card('Ngay')).toBeInTheDocument();
  });

  it('nội dung trắng thì không hiện', () => {
    render(<FloatMessages />);
    show({ content: '   ' });
    expect(useFloatMessages.getState().items).toEqual([]);
  });

  it('trùng nội dung đang hiện thì không chồng thêm, đếm giờ lại', async () => {
    render(<FloatMessages />);
    const first = show({ content: 'Đã dời', timeout: 5 });
    await wait(4000);
    expect(show({ content: 'Đã dời', timeout: 5 })).toBe(first);
    expect(useFloatMessages.getState().items).toHaveLength(1);
    await wait(4000);
    expect(card('Đã dời')).toBeInTheDocument();
  });

  it('timeout, order sai thì về mặc định', () => {
    show({ content: 'A', timeout: 0, order: Number.NaN });
    show({ content: 'B', timeout: -3, order: 99 });
    expect(useFloatMessages.getState().items.map(({ timeout, order }) => [timeout, order])).toEqual([
      [10, 5],
      [10, 10],
    ]);
  });

  it('màn hình hẹp: top-center gộp vào chồng top-right để không đè nhau', () => {
    vi.stubGlobal('matchMedia', (query: string) => ({
      matches: query === '(max-width: 639px)',
      addEventListener: () => {},
      removeEventListener: () => {},
    }));
    render(<FloatMessages />);
    show({ content: 'Phải' });
    show({ content: 'Giữa', location: 'top-center' });
    expect(card('Giữa')!.closest('ol')).toBe(card('Phải')!.closest('ol'));
    expect(visual('Phải', 'Giữa')).toEqual(['Giữa', 'Phải']);
    vi.unstubAllGlobals();
  });

  it('bấm đóng khi hộp thoại đang mở thì hộp thoại vẫn mở', async () => {
    vi.useRealTimers();
    const onClose = vi.fn();
    render(
      <>
        <Dialog open onClose={onClose} title="Đang mở" actions={[{ label: 'OK' }]} />
        <FloatMessages />
      </>,
    );
    show({ content: 'Xong' });
    const close = card('Xong')!.querySelector<HTMLButtonElement>('button')!;
    fireEvent.pointerDown(close);
    fireEvent.click(close);
    expect(onClose).not.toHaveBeenCalled();
  });
});
