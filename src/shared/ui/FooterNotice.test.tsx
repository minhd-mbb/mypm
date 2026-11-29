import { act, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { NOTICE_MS, useNotice } from '../lib/notice';
import { FooterNotice } from './FooterNotice';

beforeEach(() => {
  vi.useFakeTimers();
  useNotice.setState({ notice: null });
});
afterEach(() => vi.useRealTimers());

const show = (text: string) => act(() => useNotice.getState().show(text));
const wait = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms));

describe('thông báo kết quả', () => {
  it('hiện, nhấp nháy, rồi tự ẩn', async () => {
    render(<FooterNotice />);
    expect(screen.getByRole('status')).toBeEmptyDOMElement();
    show('Đã thêm 3 mục');
    expect(screen.getByText('Đã thêm 3 mục')).toHaveClass('notice-blink');
    await wait(NOTICE_MS - 1);
    expect(screen.getByText('Đã thêm 3 mục')).toBeInTheDocument();
    await wait(1);
    expect(screen.queryByText('Đã thêm 3 mục')).not.toBeInTheDocument();
  });

  it('thông báo mới thay cái cũ và đếm lại', async () => {
    render(<FooterNotice />);
    show('Một');
    await wait(NOTICE_MS - 500);
    show('Hai');
    expect(screen.queryByText('Một')).not.toBeInTheDocument();
    await wait(NOTICE_MS - 500);
    expect(screen.getByText('Hai')).toBeInTheDocument();
  });

  it('cùng nội dung lần nữa thì nhấp nháy lại', () => {
    render(<FooterNotice />);
    show('Một');
    const first = screen.getByText('Một');
    show('Một');
    expect(screen.getByText('Một')).not.toBe(first);
  });
});
