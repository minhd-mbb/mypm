import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router';
import { beforeEach, describe, expect, it } from 'vitest';
import { resetStore } from '../../../test/api';
import { NO_FILTER } from '../domain/filter';
import { withDates } from '../domain/tree';
import ProjectsModule from '../ProjectsModule';
import { useData } from '../store/data';
import { useProjectsUi } from '../store/ui';

const T1 = 's1-p1-e1-t1';
const U1 = `${T1}-u1`;
const name = (id: string) => useData.getState().items[id].name;
const open = (url: string) =>
  render(
    <MemoryRouter initialEntries={[url]}>
      <Routes>
        <Route path="/projects/*" element={<ProjectsModule />} />
      </Routes>
    </MemoryRouter>,
  );
const row = (id: string) => screen.getByRole('button', { name: name(id) }).closest('tr')!;

beforeEach(() => {
  resetStore();
  useProjectsUi.setState({ expanded: {}, focus: {}, sidebarOpen: {}, filter: NO_FILTER, listSort: null, lock: null });
  const items = useData.getState().items;
  useData.setState({ items: { ...items, [U1]: withDates(items[U1], undefined, undefined) } });
});

describe('mục chưa có ngày', () => {
  it('Danh sách: ô ngày trống, số ngày tắt; đặt từng ngày được', async () => {
    open(`/projects/list?scope=${T1}`);
    await screen.findByRole('button', { name: name(U1) });
    const start = within(row(U1)).getByLabelText(`Bắt đầu của ${name(U1)}`);
    const days = within(row(U1)).getByLabelText(`Số ngày của ${name(U1)}`);
    expect(start).toHaveValue('');
    expect(days).toHaveValue(null);
    expect(days).toBeDisabled();
    fireEvent.change(start, { target: { value: '2026-10-05' } });
    expect(useData.getState().items[U1].start).toBe('2026-10-05');
    expect(useData.getState().items[U1]).not.toHaveProperty('end');
    expect(days).toBeEnabled();
    fireEvent.change(start, { target: { value: '' } });
    expect(useData.getState().items[U1]).not.toHaveProperty('start');
  });

  it('bảng chi tiết và Mindmap không hiện ngày sai', async () => {
    open(`/projects/list?scope=${T1}&item=${U1}`);
    const panel = await screen.findByRole('dialog');
    expect(within(panel).getByLabelText('Bắt đầu')).toHaveValue('');
    expect(within(panel).getByLabelText('Kết thúc')).toHaveValue('');
    expect(document.body.textContent).not.toContain('NaN');
  });

  it('thêm mục mới: hai ngày để trống, lưu không có ngày', async () => {
    open(`/projects/list?scope=${T1}&new=${T1}`);
    const panel = within(await screen.findByRole('dialog'));
    expect(panel.getByLabelText('Bắt đầu')).toHaveValue('');
    expect(panel.getByLabelText('Kết thúc')).toHaveValue('');
    await userEvent.type(panel.getByLabelText('Tên'), 'Việc chưa hẹn');
    await userEvent.click(panel.getByRole('button', { name: 'Save' }));
    const added = () => Object.values(useData.getState().items).find((i) => i.name === 'Việc chưa hẹn');
    await waitFor(() => expect(added()).toBeDefined());
    const item = added()!;
    expect(item.parentId).toBe(T1);
    expect(item).not.toHaveProperty('start');
    expect(item).not.toHaveProperty('end');
  });
});
