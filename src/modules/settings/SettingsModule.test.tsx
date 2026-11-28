import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router';
import { describe, expect, it } from 'vitest';
import SettingsModule from './SettingsModule';

describe('Cài đặt → Dữ liệu', () => {
  it('không còn nút đặt lại, chỉ hướng dẫn lệnh nạp dữ liệu mẫu', () => {
    render(
      <MemoryRouter initialEntries={['/settings/data']}>
        <Routes>
          <Route path="/settings/*" element={<SettingsModule />} />
        </Routes>
      </MemoryRouter>,
    );
    expect(screen.queryByRole('button', { name: /đặt lại/i })).not.toBeInTheDocument();
    expect(screen.getByText('npm run db:seed -- --reset')).toBeInTheDocument();
  });
});
