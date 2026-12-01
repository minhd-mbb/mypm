import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { DaysInput } from './DaysInput';

const LABEL = 'Số ngày của Khảo sát';

function show(start = 9) {
  const onCommit = vi.fn();
  function Host() {
    const [value, setValue] = useState(start);
    return (
      <>
        <DaysInput
          label={LABEL}
          value={value}
          onCommit={(next) => {
            onCommit(next);
            setValue(next);
          }}
        />
        <button type="button">ngoài</button>
      </>
    );
  }
  render(<Host />);
  return onCommit;
}
const field = () => screen.getByRole<HTMLInputElement>('spinbutton', { name: LABEL });
const slider = () => screen.queryByRole<HTMLInputElement>('slider', { name: LABEL });
const open = () => userEvent.click(field());
const slide = (value: number) => fireEvent.change(slider()!, { target: { value: String(value) } });
const outside = () => userEvent.click(screen.getByRole('button', { name: 'ngoài' }));
const type = async (text: string) => {
  await userEvent.clear(field());
  if (text) await userEvent.type(field(), text);
};

describe('DaysInput: thanh trượt', () => {
  it('chưa bấm thì không hiện; bấm vào ô thì hiện 0–30, con trỏ vẫn ở ô', async () => {
    show();
    expect(slider()).not.toBeInTheDocument();
    await open();
    expect([slider()!.min, slider()!.max, slider()!.step, slider()!.value]).toEqual(['0', '30', '1', '9']);
    expect(field()).toHaveFocus();
  });

  it('đang kéo chỉ đổi số trong ô; thả chuột thì lưu và đóng', async () => {
    const onCommit = show();
    await open();
    slide(17);
    expect(field().value).toBe('17');
    expect(onCommit).not.toHaveBeenCalled();
    fireEvent.pointerUp(slider()!);
    expect(onCommit.mock.calls).toEqual([[17]]);
    expect(slider()).not.toBeInTheDocument();
    expect(field().value).toBe('17');
  });

  it('kéo về 0 thì lưu 1', async () => {
    const onCommit = show();
    await open();
    slide(0);
    fireEvent.pointerUp(slider()!);
    expect(onCommit.mock.calls).toEqual([[1]]);
    expect(field().value).toBe('1');
  });

  it('bấm núm mà không kéo thì không đổi gì, kể cả khi giá trị trên 30', async () => {
    const onCommit = show(45);
    await open();
    expect(slider()!.value).toBe('30');
    fireEvent.pointerUp(slider()!);
    expect(onCommit).not.toHaveBeenCalled();
    expect(field().value).toBe('45');
    expect(slider()).toBeInTheDocument();
  });

  it('phím mũi tên trên thanh rồi Enter thì lưu', async () => {
    const onCommit = show();
    await open();
    slider()!.focus();
    slide(10);
    fireEvent.keyDown(slider()!, { key: 'Enter' });
    expect(onCommit.mock.calls).toEqual([[10]]);
    expect(slider()).not.toBeInTheDocument();
  });

  it.each(['Esc', 'bấm ra ngoài'])('đang chỉnh thanh mà %s thì bỏ', async (how) => {
    const onCommit = show();
    await open();
    slider()!.focus();
    slide(22);
    if (how === 'Esc') await userEvent.keyboard('{Escape}');
    else await outside();
    expect(onCommit).not.toHaveBeenCalled();
    expect(slider()).not.toBeInTheDocument();
    expect(field().value).toBe('9');
  });

  it('chuyển từ ô sang thanh trượt không áp dụng chữ đang gõ', async () => {
    const onCommit = show();
    await open();
    await type('45');
    fireEvent.blur(field(), { relatedTarget: slider() });
    expect(onCommit).not.toHaveBeenCalled();
  });
});

describe('DaysInput: gõ số', () => {
  it('gõ trên 30 thì núm ở mức tối đa, Enter lưu đúng số đã gõ', async () => {
    const onCommit = show();
    await open();
    await type('45');
    expect(slider()!.value).toBe('30');
    await userEvent.keyboard('{Enter}');
    expect(onCommit.mock.calls).toEqual([[45]]);
    expect(slider()).not.toBeInTheDocument();
  });

  it('núm đi theo số đang gõ', async () => {
    show();
    await open();
    await type('12');
    expect(slider()!.value).toBe('12');
  });

  it('rời ô thì lưu', async () => {
    const onCommit = show();
    await open();
    await type('3650');
    await outside();
    expect(onCommit.mock.calls).toEqual([[3650]]);
  });

  it('Esc bỏ chữ đang gõ', async () => {
    const onCommit = show();
    await open();
    await type('12');
    await userEvent.keyboard('{Escape}');
    expect(field().value).toBe('9');
    expect(onCommit).not.toHaveBeenCalled();
  });

  it.each(['', '0', '3651', '1.5'])('"%s" bị bỏ', async (text) => {
    const onCommit = show();
    await open();
    await type(text);
    await outside();
    expect(field().value).toBe('9');
    expect(onCommit).not.toHaveBeenCalled();
  });
});
