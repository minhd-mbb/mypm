import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { Tooltip } from './Tooltip';

const show = () =>
  render(
    <Tooltip content="In Progress">
      <button type="button" aria-label="Nút" />
    </Tooltip>,
  );
const tip = () => screen.queryByRole('tooltip');

describe('Tooltip', () => {
  it('chưa trỏ vào thì không hiện', () => {
    show();
    expect(tip()).not.toBeInTheDocument();
  });

  it('trỏ vào là hiện ngay', async () => {
    show();
    await userEvent.hover(screen.getByRole('button'));
    // Không tua thời gian và không chờ: độ trễ phải bằng 0.
    expect(screen.getByRole('tooltip')).toHaveTextContent('In Progress');
  });

  it('focus bằng bàn phím cũng hiện, Esc thì ẩn', async () => {
    show();
    await userEvent.tab();
    expect(screen.getByRole('tooltip')).toHaveTextContent('In Progress');
    await userEvent.keyboard('{Escape}');
    expect(tip()).not.toBeInTheDocument();
  });

  it('disabled: không hiện nhãn', async () => {
    render(
      <Tooltip content="Ẩn" disabled>
        <button type="button">nút</button>
      </Tooltip>,
    );
    await userEvent.hover(screen.getByRole('button', { name: 'nút' }));
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
  });
});
