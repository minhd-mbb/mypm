import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { PercentSlider } from './PercentSlider';

const LABEL = '% hoàn thành của Khảo sát';

function show(value = 45) {
  const onCommit = vi.fn();
  render(<PercentSlider value={value} label={LABEL} onCommit={onCommit} />);
  return onCommit;
}
const trigger = () => screen.getByRole('button', { name: LABEL });
const open = () => userEvent.click(trigger());
const slider = () => screen.queryByRole<HTMLInputElement>('slider', { name: LABEL });
const stop = (name: string) => screen.getByRole('button', { name });

describe('PercentSlider', () => {
  it('nút hiện giá trị; bấm mới mở thanh trượt', async () => {
    show();
    expect(trigger()).toHaveTextContent('45%');
    expect(slider()).not.toBeInTheDocument();
    await open();
    expect(slider()).toHaveValue('45');
    expect(slider()).toHaveFocus();
  });

  it('nút có viền sẵn để nhận ra là bấm được', () => {
    show();
    expect(trigger()).toHaveClass('border-line-strong');
    expect(trigger()).not.toHaveClass('border-transparent');
  });

  it('có mười một chốt từ 0% đến 100%', async () => {
    show();
    await open();
    for (let n = 0; n <= 100; n += 10) expect(stop(`${n}%`)).toBeInTheDocument();
  });

  it('bấm chốt thì lưu và đóng', async () => {
    const onCommit = show();
    await open();
    await userEvent.click(stop('70%'));
    expect(onCommit.mock.calls).toEqual([[70]]);
    expect(slider()).not.toBeInTheDocument();
  });

  it('đang kéo chỉ đổi số hiển thị, thả mới lưu số làm tròn tới bội của 10', async () => {
    const onCommit = show();
    await open();
    fireEvent.change(slider()!, { target: { value: '63' } });
    expect(slider()).toHaveValue('60');
    expect(screen.getByRole('status')).toHaveTextContent('60%');
    expect(onCommit).not.toHaveBeenCalled();
    fireEvent.pointerUp(slider()!);
    expect(onCommit.mock.calls).toEqual([[60]]);
    expect(slider()).not.toBeInTheDocument();
  });

  it('bấm vào núm mà không kéo thì giá trị lẻ giữ nguyên, khung vẫn mở', async () => {
    const onCommit = show();
    await open();
    fireEvent.pointerUp(slider()!);
    expect(onCommit).not.toHaveBeenCalled();
    expect(slider()).toHaveValue('45');
  });

  it.each([
    ['{ArrowRight}', 50],
    ['{ArrowUp}', 50],
    ['{ArrowLeft}', 40],
    ['{ArrowDown}', 40],
    ['{ArrowRight}{ArrowRight}', 60],
    ['{Home}', 0],
    ['{End}', 100],
  ])('bàn phím %s rồi Enter lưu %i', async (keys, expected) => {
    const onCommit = show();
    await open();
    await userEvent.keyboard(keys);
    expect(slider()).toHaveValue(String(expected));
    expect(onCommit).not.toHaveBeenCalled();
    await userEvent.keyboard('{Enter}');
    expect(onCommit.mock.calls).toEqual([[expected]]);
    expect(slider()).not.toBeInTheDocument();
  });

  it.each([
    [100, '{ArrowRight}'],
    [0, '{ArrowLeft}'],
  ])('ở %i bấm %s không vượt giới hạn', async (value, key) => {
    show(value);
    await open();
    await userEvent.keyboard(key);
    expect(slider()).toHaveValue(String(value));
  });

  it('Esc bỏ, không lưu; mở lại thấy giá trị cũ', async () => {
    const onCommit = show();
    await open();
    await userEvent.keyboard('{ArrowRight}{Escape}');
    expect(slider()).not.toBeInTheDocument();
    expect(onCommit).not.toHaveBeenCalled();
    expect(trigger()).toHaveFocus();
    await open();
    expect(slider()).toHaveValue('45');
  });

  it('chọn đúng giá trị đang có thì đóng, không lưu', async () => {
    const onCommit = show(40);
    await open();
    await userEvent.click(stop('40%'));
    expect(onCommit).not.toHaveBeenCalled();
    expect(slider()).not.toBeInTheDocument();
  });
});
