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

describe('DateInput allowEmpty', () => {
  const setup = (props: { allowEmpty?: boolean; value?: string; min?: string } = {}) => {
    const onCommit = vi.fn();
    render(<DateInput aria-label="Ngày" value={props.value ?? '2026-10-10'} onCommit={onCommit} {...props} />);
    return onCommit;
  };

  it('chọn xóa ô thì gọi onCommit với chuỗi rỗng', () => {
    const onCommit = setup({ allowEmpty: true });
    fireEvent.change(input(), { target: { value: '' } });
    expect(onCommit).toHaveBeenCalledExactlyOnceWith('');
  });

  it('xóa bằng bàn phím: lưu khi Enter', () => {
    const onCommit = setup({ allowEmpty: true });
    fireEvent.keyDown(input(), { key: 'Backspace' });
    fireEvent.change(input(), { target: { value: '' } });
    expect(onCommit).not.toHaveBeenCalled();
    fireEvent.keyDown(input(), { key: 'Enter' });
    expect(onCommit).toHaveBeenCalledExactlyOnceWith('');
  });

  it('không có allowEmpty thì ô rỗng không được nhận (hành vi cũ)', () => {
    const onCommit = setup();
    fireEvent.change(input(), { target: { value: '' } });
    fireEvent.keyDown(input(), { key: 'Enter' });
    fireEvent.blur(input());
    expect(onCommit).not.toHaveBeenCalled();
  });

  it('ô đang rỗng mà rời ô thì không gọi onCommit', () => {
    const onCommit = setup({ allowEmpty: true, value: '' });
    fireEvent.keyDown(input(), { key: '1' });
    fireEvent.blur(input());
    expect(onCommit).not.toHaveBeenCalled();
  });

  it('giá trị không rỗng vẫn theo min và nhận ngày hợp lệ', () => {
    const onCommit = setup({ allowEmpty: true, value: '', min: '2026-10-05' });
    fireEvent.change(input(), { target: { value: '2026-10-01' } });
    expect(onCommit).not.toHaveBeenCalled();
    fireEvent.change(input(), { target: { value: '2026-10-07' } });
    expect(onCommit).toHaveBeenCalledExactlyOnceWith('2026-10-07');
  });
});
