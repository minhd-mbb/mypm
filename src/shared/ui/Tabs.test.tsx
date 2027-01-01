import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, useLocation } from 'react-router';
import { describe, expect, it } from 'vitest';
import { Tabs, type TabsProps } from './Tabs';

function Where() {
  return <p>đang ở {useLocation().pathname}</p>;
}

const mount = (onSelect?: TabsProps['onSelect']) =>
  render(
    <MemoryRouter initialEntries={['/a']}>
      <Tabs label="Mục" onSelect={onSelect} items={[{ to: '/a', label: 'Một' }, { to: '/b', label: 'Hai' }]} />
      <Where />
    </MemoryRouter>,
  );

describe('Tabs', () => {
  it('mỗi tab là một liên kết, tab đang mở được đánh dấu', () => {
    mount();
    expect(screen.getByRole('link', { name: 'Một' })).toHaveAttribute('aria-current', 'page');
    fireEvent.click(screen.getByRole('link', { name: 'Hai' }));
    expect(screen.getByText('đang ở /b')).toBeInTheDocument();
  });

  it('`bare` bỏ đường kẻ dưới để nằm trong đầu trang', () => {
    render(
      <MemoryRouter>
        <Tabs bare label="Mục" items={[{ to: '/a', label: 'Một' }]} />
      </MemoryRouter>,
    );
    expect(screen.getByRole('navigation', { name: 'Mục' })).not.toHaveClass('border-b');
  });

  it('nơi gọi chặn được việc chuyển tab', () => {
    mount((_to, event) => event.preventDefault());
    fireEvent.click(screen.getByRole('link', { name: 'Hai' }));
    expect(screen.getByText('đang ở /a')).toBeInTheDocument();
  });
});
