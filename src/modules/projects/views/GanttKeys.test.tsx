import { act, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router';
import { beforeEach, describe, expect, it } from 'vitest';
import { resetStore } from '../../../test/api';
import { NO_FILTER } from '../domain/filter';
import ProjectsModule from '../ProjectsModule';
import { useData } from '../store/data';
import { useProjectsUi } from '../store/ui';

const TASK = 's1-p1-e1-t5';
const LEAF = `${TASK}-u1`;
const name = () => useData.getState().items[LEAF].name;

const open = async () => {
  render(
    <MemoryRouter initialEntries={[`/projects/gantt?scope=${TASK}`]}>
      <Routes>
        <Route path="/projects/*" element={<ProjectsModule />} />
      </Routes>
    </MemoryRouter>,
  );
  await screen.findByRole('button', { name: new RegExp(`^${name()}: `) });
  return document.querySelector<HTMLElement>(`[data-bar="${LEAF}"]`)!;
};

beforeEach(() => {
  resetStore();
  useProjectsUi.setState({ expanded: { [`gantt:${TASK}`]: true }, filter: NO_FILTER, lock: null });
});

describe('Gantt: bàn phím trên thanh', () => {
  it('Enter mở Chi tiết', async () => {
    fireEvent.keyDown(await open(), { key: 'Enter' });
    expect(await screen.findByDisplayValue(name())).toBeInTheDocument();
  });

  it('focus vào thanh thì hiện tên và khoảng ngày', async () => {
    useData.getState().setDates(LEAF, '2026-01-05', '2026-01-09');
    const bar = await open();
    act(() => bar.focus());
    const tip = await screen.findByRole('tooltip');
    expect(tip).toHaveTextContent(name());
    expect(tip).toHaveTextContent('05/01/2026 – 09/01/2026 (5 ngày)');
  });

  // Như nút thật: giữ Space không cuộn trang, nhả ra mới mở.
  it('Space mở Chi tiết khi nhả phím và không cuộn trang', async () => {
    const bar = await open();
    expect(fireEvent.keyDown(bar, { key: ' ' })).toBe(false);
    expect(screen.queryByDisplayValue(name())).not.toBeInTheDocument();
    fireEvent.keyUp(bar, { key: ' ' });
    expect(await screen.findByDisplayValue(name())).toBeInTheDocument();
  });
});
