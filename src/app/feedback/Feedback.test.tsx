import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import { useSession } from '../../shared/auth/session';
import { useNotice } from '../../shared/lib/notice';
import { resetStore, type FakeApi } from '../../test/api';
import { FeedbackButton } from './FeedbackButton';

let api: FakeApi;
beforeEach(() => {
  api = resetStore();
  useNotice.setState({ notice: null });
});

const open = async () => {
  const user = userEvent.setup();
  render(<FeedbackButton />);
  await user.click(screen.getByRole('button', { name: 'Feedback' }));
  return user;
};
const box = () => screen.getByRole<HTMLTextAreaElement>('textbox', { name: 'Nội dung feedback' });
const saveButton = () => screen.getByRole<HTMLButtonElement>('button', { name: 'Save' });
const ready = () => waitFor(() => expect(box()).toBeEnabled());

describe('mở feedback', () => {
  it('là chữ gạch dưới', () => {
    render(<FeedbackButton />);
    expect(screen.getByRole('button', { name: 'Feedback' }).className).toContain('underline');
  });

  it('nạp nội dung đã lưu, con trỏ ở cuối, ghi giờ lưu', async () => {
    api.feedback = { content: 'Ý cũ', updatedAt: new Date(2026, 10, 29, 9, 5).toISOString() };
    await open();
    await ready();
    expect(box()).toHaveValue('Ý cũ');
    expect(box()).toHaveFocus();
    expect(box().selectionStart).toBe(4);
    expect(screen.getByText('Lưu lần cuối: 29/11/2026 09:05')).toBeInTheDocument();
  });

  it('chưa lưu lần nào thì ô rỗng, không ghi giờ', async () => {
    await open();
    await ready();
    expect(box()).toHaveValue('');
    expect(screen.queryByText(/Lưu lần cuối/)).not.toBeInTheDocument();
  });

  it('tải lỗi thì khóa ô và Save; Thử lại nạp được', async () => {
    api.feedback = { content: 'Ý cũ', updatedAt: null };
    api.failReads = true;
    const user = await open();
    expect(await screen.findByRole('alert')).toHaveTextContent('Không tải được feedback đã lưu.');
    expect(box()).toBeDisabled();
    expect(saveButton()).toBeDisabled();
    api.failReads = false;
    await user.click(screen.getByRole('button', { name: 'Thử lại' }));
    await ready();
    expect(box()).toHaveValue('Ý cũ');
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });
});

describe('lưu feedback', () => {
  it('gửi nội dung, đóng popup, báo ở thanh trạng thái; mở lại thấy nội dung mới', async () => {
    api.feedback = { content: 'Dòng một', updatedAt: null };
    const user = await open();
    await ready();
    await user.type(box(), '{Enter}Dòng hai');
    await user.click(saveButton());
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(api.feedbackSaves).toEqual(['Dòng một\nDòng hai']);
    expect(useNotice.getState().notice?.text).toBe('Đã lưu feedback');
    await user.click(screen.getByRole('button', { name: 'Feedback' }));
    await ready();
    expect(box()).toHaveValue('Dòng một\nDòng hai');
  });

  it('lưu lỗi thì popup và nội dung còn nguyên', async () => {
    const user = await open();
    await ready();
    await user.type(box(), 'Ý mới');
    api.failWrites = true;
    await user.click(saveButton());
    expect(await screen.findByRole('alert')).toHaveTextContent('Không lưu được.');
    expect(box()).toHaveValue('Ý mới');
    expect(useNotice.getState().notice).toBeNull();
    api.failWrites = false;
    await user.click(saveButton());
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  });

  it('giới hạn 20.000 ký tự', async () => {
    await open();
    await ready();
    expect(box()).toHaveAttribute('maxlength', '20000');
  });

  it('hết phiên khi lưu thì chuyển sang đăng nhập, không báo đã lưu', async () => {
    const user = await open();
    await ready();
    await user.type(box(), 'Ý mới');
    api.signedIn = false;
    await user.click(saveButton());
    await waitFor(() => expect(useSession.getState().status).toBe('out'));
    expect(useNotice.getState().notice).toBeNull();
  });
});

describe('đóng popup', () => {
  it('chưa sửa gì thì Esc đóng', async () => {
    const user = await open();
    await ready();
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('đang sửa dở thì Esc không đóng; nút Đóng bỏ phần sửa', async () => {
    api.feedback = { content: 'Ý cũ', updatedAt: null };
    const user = await open();
    await ready();
    await user.type(box(), ' thêm');
    await user.keyboard('{Escape}');
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Đóng' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(api.feedbackSaves).toEqual([]);
    await user.click(screen.getByRole('button', { name: 'Feedback' }));
    await ready();
    expect(box()).toHaveValue('Ý cũ');
  });

  it('đang lưu thì khóa cả hai nút', async () => {
    const user = await open();
    await ready();
    await user.type(box(), 'a');
    let release!: () => void;
    api.hold = new Promise((resolve) => (release = resolve));
    await user.click(saveButton());
    expect(saveButton()).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Đóng' })).toBeDisabled();
    await act(async () => release());
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  });
});
