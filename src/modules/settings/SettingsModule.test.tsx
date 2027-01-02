import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router';
import { describe, expect, it, vi } from 'vitest';
import { useTheme } from '../../shared/theme';
import { resetStore } from '../../test/api';
import SettingsModule from './SettingsModule';

const COMMAND = 'npm run db:seed -- --reset';
const show = () =>
  render(
    <MemoryRouter initialEntries={['/settings/data']}>
      <Routes>
        <Route path="/settings/*" element={<SettingsModule />} />
      </Routes>
    </MemoryRouter>,
  );

describe('Cài đặt → Giao diện', () => {
  it('là rãnh chọn bốn theme, bấm thì đổi ngay', () => {
    resetStore();
    useTheme.getState().setTheme('light');
    render(
      <MemoryRouter initialEntries={['/settings/appearance']}>
        <Routes>
          <Route path="/settings/*" element={<SettingsModule />} />
        </Routes>
      </MemoryRouter>,
    );
    expect(screen.getByRole('group', { name: 'Chế độ hiển thị' })).toBeInTheDocument();
    expect(screen.getAllByRole('radio')).toHaveLength(4);
    expect(screen.getByRole('radio', { name: 'Sáng' })).toBeChecked();
    fireEvent.click(screen.getByRole('radio', { name: 'Tối' }));
    expect(useTheme.getState().theme).toBe('dark');
    useTheme.getState().setTheme('light');
  });
});

describe('Cài đặt → Dữ liệu', () => {
  it('database local: không còn nút đặt lại, chỉ hướng dẫn lệnh nạp dữ liệu mẫu', async () => {
    resetStore();
    show();
    expect(await screen.findByText(COMMAND)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /đặt lại/i })).not.toBeInTheDocument();
  });

  // Lệnh này xóa dữ liệu: không đưa ra ở nơi dữ liệu là thật.
  it('database trên máy chủ: không hiện lệnh nạp dữ liệu mẫu', async () => {
    vi.stubGlobal('fetch', async () => new Response(JSON.stringify({ ok: true, target: 'supabase' })));
    show();
    expect(await screen.findByText(/quản lý trên máy chủ/)).toBeInTheDocument();
    expect(screen.queryByText(COMMAND)).not.toBeInTheDocument();
    vi.unstubAllGlobals();
  });
});
