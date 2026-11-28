import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DateInput } from './DateInput';

const showPicker = vi.fn();
const input = () => screen.getByLabelText('Ngày');
const show = (props: { disabled?: boolean; readOnly?: boolean; onClick?: () => void } = {}) =>
  render(<DateInput aria-label="Ngày" value="2026-10-10" onCommit={vi.fn()} {...props} />);

describe('DateInput', () => {
  // jsdom chưa có showPicker.
  beforeEach(() => {
    showPicker.mockReset();
    HTMLInputElement.prototype.showPicker = showPicker;
  });
  afterEach(() => {
    delete (HTMLInputElement.prototype as Partial<HTMLInputElement>).showPicker;
  });

  it('bấm vào giá trị ngày thì mở lịch', () => {
    show();
    fireEvent.click(input());
    expect(showPicker).toHaveBeenCalledOnce();
  });

  it.each([{ disabled: true }, { readOnly: true }])('không mở lịch khi %j', (props) => {
    show(props);
    fireEvent.click(input());
    expect(showPicker).not.toHaveBeenCalled();
  });

  it('vẫn gọi onClick được truyền vào', () => {
    const onClick = vi.fn();
    show({ onClick });
    fireEvent.click(input());
    expect(onClick).toHaveBeenCalledOnce();
  });

  it('trình duyệt từ chối hoặc không hỗ trợ thì không lỗi', () => {
    showPicker.mockImplementation(() => {
      throw new DOMException('NotAllowedError');
    });
    show();
    expect(() => fireEvent.click(input())).not.toThrow();
    delete (HTMLInputElement.prototype as Partial<HTMLInputElement>).showPicker;
    expect(() => fireEvent.click(input())).not.toThrow();
  });
});

describe('DateInput khi gõ bàn phím', () => {
  const setup = () => {
    const onCommit = vi.fn();
    render(<DateInput aria-label="Ngày" value="2026-10-10" onCommit={onCommit} />);
    return onCommit;
  };
  const type = (value: string) => {
    fireEvent.keyDown(input(), { key: '2' });
    fireEvent.change(input(), { target: { value } });
  };

  it('giá trị đang gõ dở chưa được áp dụng; rời ô mới áp dụng giá trị cuối', () => {
    const onCommit = setup();
    type('2026-10-02');
    type('2026-10-25');
    expect(onCommit).not.toHaveBeenCalled();
    fireEvent.blur(input());
    expect(onCommit).toHaveBeenCalledExactlyOnceWith('2026-10-25');
  });

  it('Enter áp dụng ngay, rời ô không áp dụng lần nữa', () => {
    const onCommit = setup();
    type('2026-10-25');
    fireEvent.keyDown(input(), { key: 'Enter' });
    fireEvent.blur(input());
    expect(onCommit).toHaveBeenCalledExactlyOnceWith('2026-10-25');
  });

  it('Esc bỏ giá trị đang gõ', () => {
    const onCommit = setup();
    type('2026-10-25');
    fireEvent.keyDown(input(), { key: 'Escape' });
    fireEvent.blur(input());
    expect(onCommit).not.toHaveBeenCalled();
  });

  it('chọn trong lịch (không gõ phím) thì áp dụng ngay', () => {
    const onCommit = setup();
    fireEvent.click(input());
    fireEvent.change(input(), { target: { value: '2026-10-25' } });
    expect(onCommit).toHaveBeenCalledExactlyOnceWith('2026-10-25');
  });
});
