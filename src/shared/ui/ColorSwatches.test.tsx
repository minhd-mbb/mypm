import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it } from 'vitest';
import { ColorSwatches } from './ColorSwatches';

const OPTIONS = [
  { id: 'red', label: 'Đỏ', className: 'bg-mind-red' },
  { id: 'blue', label: 'Xanh dương', className: 'bg-mind-blue' },
];
function Demo() {
  const [value, setValue] = useState<string | null>(null);
  return <ColorSwatches label="Màu" value={value} options={OPTIONS} onChange={setValue} />;
}
const radio = (name: string) => screen.getByRole('radio', { name });

describe('ColorSwatches', () => {
  it('chọn màu rồi bỏ màu', async () => {
    render(<Demo />);
    expect(screen.getByRole('group', { name: 'Màu' })).toBeInTheDocument();
    expect(radio('Không màu')).toBeChecked();
    await userEvent.click(radio('Đỏ'));
    expect(radio('Đỏ')).toBeChecked();
    await userEvent.click(radio('Không màu'));
    expect(radio('Không màu')).toBeChecked();
  });

  it('phím mũi tên đổi màu', async () => {
    render(<Demo />);
    radio('Không màu').focus();
    await userEvent.keyboard('{ArrowRight}');
    expect(radio('Đỏ')).toBeChecked();
  });
});
