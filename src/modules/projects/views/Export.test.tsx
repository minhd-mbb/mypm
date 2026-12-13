import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { resetStore, type FakeApi } from '../../../test/api';
import { useFloatMessages } from '../../../shared/lib/floatMessage';
import { NO_FILTER } from '../domain/filter';
import ProjectsModule from '../ProjectsModule';
import { useProjectsUi } from '../store/ui';

const written = vi.hoisted(() => ({ calls: [] as { data: { value?: unknown }[][]; file: string }[], fail: false }));
vi.mock('write-excel-file/browser', () => ({
  default: (data: { value?: unknown }[][]) => ({
    toFile: async (file: string) => {
      if (written.fail) throw new Error('hỏng');
      written.calls.push({ data, file });
    },
  }),
}));

const T1 = 's1-p1-e1-t1';
const open = (view: string) =>
  render(
    <MemoryRouter initialEntries={[`/projects/${view}?scope=${T1}`]}>
      <Routes>
        <Route path="/projects/*" element={<ProjectsModule />} />
      </Routes>
    </MemoryRouter>,
  );
const ask = async () => userEvent.click(await screen.findByRole('button', { name: 'Xuất Excel' }));
/** Bấm nút rồi đồng ý ở hộp xác nhận. */
const press = async () => {
  await ask();
  await userEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Xuất' }));
};
const names = () => written.calls[0].data.slice(1).map((row) => row[2].value);

let api: FakeApi;

beforeEach(() => {
  api = resetStore();
  written.calls = [];
  written.fail = false;
  useProjectsUi.setState({ expanded: {}, focus: {}, filter: NO_FILTER, listSort: null, lock: null });
});

describe('nút Xuất Excel', () => {
  it('Gantt: ô tiêu đề ngày lễ tô vàng; không tải được ngày lễ thì vẫn xuất và báo', async () => {
    api.holidays = [{ date: '2026-10-07', name: 'Nghỉ thử' }];
    open('gantt');
    const color = () =>
      (written.calls.at(-1)!.data[0] as { value?: unknown; backgroundColor?: string }[]).find((c) => c.value === '07/10')!
        .backgroundColor;
    await press();
    await vi.waitFor(() => expect(written.calls).toHaveLength(1));
    expect(color()).toBe('#fef08a');
    api.failReads = true;
    await press();
    await vi.waitFor(() => expect(written.calls).toHaveLength(2));
    expect(color()).toBe('#e2e8f0');
    expect(useFloatMessages.getState().items.at(-1)).toMatchObject({ highlight: 'warning', timeout: 5 });
  });

  it('hỏi trước khi xuất; Hủy thì không xuất', async () => {
    open('list');
    await ask();
    const dialog = screen.getByRole('dialog');
    expect(dialog).toHaveTextContent('5 dòng đang hiện');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Hủy' }));
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(written.calls).toHaveLength(0);
  });

  it('Danh sách: xuất đúng các dòng đang hiện, theo sort', async () => {
    useProjectsUi.setState({ listSort: { key: 'start', dir: 'desc' } });
    open('list');
    await press();
    await vi.waitFor(() => expect(written.calls).toHaveLength(1));
    expect(written.calls[0].file).toMatch(/^mypm-danh-sach-\d{8}\.xlsx$/);
    const shown = [...document.querySelectorAll('tr[data-reorder-row]')].map((tr) => tr.querySelector('button.min-w-0')!.textContent);
    expect(names()).toEqual(shown);
    expect(written.calls[0].data[0]).toHaveLength(10);
  });

  it('Gantt: thêm cột thời gian; lỗi ghi file thì báo', async () => {
    open('gantt');
    await press();
    await vi.waitFor(() => expect(written.calls).toHaveLength(1));
    expect(written.calls[0].file).toMatch(/^mypm-gantt-\d{8}\.xlsx$/);
    expect(written.calls[0].data[0].length).toBeGreaterThan(10);
    expect(names()).toHaveLength(5);
    written.fail = true;
    await press();
    await vi.waitFor(() =>
      expect(useFloatMessages.getState().items.at(-1)).toMatchObject({ highlight: 'error', timeout: 5 }),
    );
  });
});
