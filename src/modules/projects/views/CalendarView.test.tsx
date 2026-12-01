import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { beforeEach, describe, expect, it } from 'vitest';
import { resetStore } from '../../../test/api';
import { NO_FILTER } from '../domain/filter';
import { useData } from '../store/data';
import { useProjectsUi } from '../store/ui';
import CalendarView from './CalendarView';

const show = () =>
  render(
    <MemoryRouter initialEntries={['/projects/calendar']}>
      <CalendarView />
    </MemoryRouter>,
  );

beforeEach(() => {
  resetStore();
  useProjectsUi.setState({ filter: NO_FILTER });
});

describe('Lịch tháng', () => {
  it('có lưới tháng và hàng chú giải', () => {
    show();
    expect(screen.getByRole('table')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Hôm nay' })).toBeInTheDocument();
    expect(screen.getByRole('list', { name: 'Chú giải trạng thái' })).toBeInTheDocument();
  });

  it('không hiện công việc nào và không có ô chọn cấp', () => {
    const { container } = show();
    const names = Object.values(useData.getState().items).map((item) => item.name);
    expect(names.filter((name) => container.textContent!.includes(name))).toEqual([]);
    expect(screen.queryByRole('combobox')).not.toBeInTheDocument();
  });

  it('lọc không mục nào khớp cũng không phủ thông báo lên lịch', () => {
    useProjectsUi.setState({ filter: { statuses: ['done'], urgent: true } });
    show();
    expect(screen.queryByText('Không có mục nào khớp bộ lọc')).not.toBeInTheDocument();
  });
});
