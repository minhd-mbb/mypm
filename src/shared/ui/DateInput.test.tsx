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
