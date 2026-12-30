import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { beforeEach, describe, expect, it } from 'vitest';
import { useSession } from '../shared/auth/session';
import { FAKE_USER } from '../test/api';
import { ModuleSwitcher } from './ModuleSwitcher';

const show = (layout: 'rail' | 'list') =>
  render(
    <MemoryRouter initialEntries={['/projects/list']}>
      <ModuleSwitcher layout={layout} />
    </MemoryRouter>,
  );
const link = (name: string) => screen.getByRole('link', { name });

beforeEach(() => useSession.setState({ status: 'in', user: FAKE_USER }));

describe('thanh module', () => {
  it('chỉ hiện icon, tên đọc được qua nhãn', () => {
    show('rail');
    expect(link('Dự án')).toHaveTextContent('');
    expect(link('Cài đặt')).toHaveTextContent('');
    expect(screen.queryByText('Dự án')).not.toBeInTheDocument();
  });

  it('trỏ vào là hiện tên ngay', async () => {
    show('rail');
    await userEvent.hover(link('Cài đặt'));
    // Không chờ, không tua giờ: độ trễ phải bằng 0.
    expect(screen.getByRole('tooltip')).toHaveTextContent('Cài đặt');
  });

  it.each(['rail', 'list'] as const)('logo (%s): ảnh apps.png, chỉ để trang trí', (layout) => {
    show(layout);
    const logo = document.querySelector('img')!;
    expect(logo).toHaveAttribute('src', '/apps.png');
    expect(logo).toHaveAttribute('alt', '');
  });

  it('đánh dấu module đang mở', () => {
    show('rail');
    expect(link('Dự án')).toHaveAttribute('aria-current', 'page');
    expect(link('Dự án').className).toContain('bg-selected');
    expect(link('Cài đặt').className).not.toContain('bg-selected');
  });

  it('menu trượt vẫn hiện chữ', () => {
    show('list');
    expect(link('Dự án')).toHaveTextContent('Dự án');
  });
});
