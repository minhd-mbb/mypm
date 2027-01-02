/** Dòng của view Hôm nay: cột ngày, số ngày làm việc còn lại, ô trạng thái gọn, đi tới Danh sách. */
import { act, fireEvent, render, waitFor, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { resetStore, type FakeApi } from '../../../test/api';
import { useFloatMessages } from '../../../shared/lib/floatMessage';
import { NO_FILTER } from '../domain/filter';
import ProjectsModule from '../ProjectsModule';
import { useData } from '../store/data';
import { useProjectsUi } from '../store/ui';

const SPACE = 's1';
const PROJECT = 's1-p1';
const EPIC = 's1-p1-e1';
const T1 = `${EPIC}-t1`;
const U1 = `${T1}-u1`;
let api: FakeApi;
let at = '';

function Where() {
  const location = useLocation();
  at = location.pathname + location.search;
  return null;
}
const open = (path: string) =>
  render(
    <MemoryRouter initialEntries={[`/projects/${path}`]}>
      <Routes>
        <Route path="/projects/*" element={<ProjectsModule />} />
      </Routes>
      <Where />
    </MemoryRouter>,
  );
const name = (id: string) => useData.getState().items[id].name;
const set = (id: string, patch: object) =>
  useData.setState((s) => ({ items: { ...s.items, [id]: { ...s.items[id], ...patch } } }));
const card = async (id: string) => {
  await waitFor(() => expect(document.querySelector(`tr[data-item="${id}"]`)).not.toBeNull());
  return document.querySelector<HTMLElement>(`tr[data-item="${id}"]`)!;
};
const part = (li: HTMLElement, key: string) => li.querySelector<HTMLElement>(`[data-${key}]`)!;
const listRow = (id: string) => document.querySelector<HTMLElement>(`tr[data-reorder-row="${id}"]`);

describe('Hôm nay: các cột', () => {
  it('bảng có tiêu đề cột, nên đọc được đâu là ngày bắt đầu, đâu là ngày kết thúc', async () => {
    open('today');
    await card(U1);
    const table = document.querySelector('table')!;
    expect([...table.querySelectorAll('th')].map((th) => th.textContent)).toEqual([
      'Công việc',
      'Trạng thái',
      'Bắt đầu',
      'Kết thúc',
      'Còn lại',
      'Check-in',
      'Hôm nay',
    ]);
  });
});

beforeEach(() => {
  api = resetStore();
  useProjectsUi.setState({ filter: NO_FILTER, expanded: {}, lock: null, focus: {}, folder: false });
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date('2026-12-14T09:00:00'));
  api.today = [U1];
  set(U1, { status: 'in_progress' });
});
afterEach(() => {
  vi.useRealTimers();
});

describe('ngày và số ngày còn lại', () => {
  it('ngày bắt đầu, ngày kết thúc, số ngày làm việc còn lại ở ba cột', async () => {
    set(U1, { start: '2026-12-08', end: '2026-12-18' });
    open('today');
    const li = await card(U1);
    expect(part(li, 'start')).toHaveTextContent('08/12');
    expect(part(li, 'end')).toHaveTextContent('18/12');
    await waitFor(() => expect(part(li, 'left')).toHaveTextContent('Còn 4 ngày'));
  });

  it('trừ ngày lễ', async () => {
    api.holidays = [{ date: '2026-12-16', name: 'Nghỉ' }];
    set(U1, { end: '2026-12-18' });
    open('today');
    const li = await card(U1);
    await waitFor(() => expect(part(li, 'left')).toHaveTextContent('Còn 3 ngày'));
  });

  it('quá hạn ghi số ngày trễ màu đỏ', async () => {
    set(U1, { start: '2026-12-01', end: '2026-12-09' });
    open('today');
    const li = await card(U1);
    const left = await within(li).findByText('Trễ 3 ngày');
    expect(left).toHaveClass('text-danger');
  });

  it('đã đóng hoặc chưa có ngày kết thúc thì để trống', async () => {
    api.today = [U1, 's2'];
    set(U1, { end: '2026-12-18', status: 'done' });
    set('s2', { end: '2026-12-18' });
    open('today');
    const open2 = await card('s2');
    await waitFor(() => expect(part(open2, 'left')).toHaveTextContent(/Còn|Trễ|Đến hạn/));
    expect(part(await card(U1), 'left')).toBeEmptyDOMElement();
  });

  it('không tải được ngày lễ thì chỉ trừ cuối tuần và báo', async () => {
    set(U1, { end: '2026-12-18' });
    api.failReads = true;
    open('today');
    const li = await card(U1);
    await waitFor(() => expect(part(li, 'left')).toHaveTextContent('Còn 4 ngày'));
    expect(useFloatMessages.getState().items.map((m) => m.highlight)).toContain('warning');
  });

  it('ô trạng thái gọn bằng nút Check-in', async () => {
    open('today');
    const li = await card(U1);
    const select = within(li).getByRole('combobox', { name: 'Trạng thái' });
    // Cùng cao 32px với nút Check-in.
    expect(select.closest('span')).toHaveClass('min-h-8');
    // Cảm ứng: vùng chạm vẫn 44px nhưng chip không phình ra.
    expect(select.closest('span')).not.toHaveClass('pointer-coarse:min-h-11');
    expect(select).toHaveClass('pointer-coarse:min-h-11', 'pointer-coarse:-my-1.5');
  });
});

describe('Xem trong Danh sách', () => {
  const locate = async (id: string) =>
    fireEvent.click(within(await card(id)).getByRole('button', { name: `Xem trong Danh sách: ${name(id)}` }));

  it('sang Danh sách, mở các nhánh cha và tô sáng dòng rồi thôi', async () => {
    useProjectsUi.setState({ expanded: { [`list:${SPACE}`]: false }, filter: { ...NO_FILTER, urgent: true } });
    set(U1, { urgent: false });
    open('today');
    await card(U1);
    vi.useRealTimers();
    vi.useFakeTimers({ shouldAdvanceTime: true });
    await locate(U1);
    expect(at).toBe('/projects/list');
    for (const id of [SPACE, PROJECT, EPIC, T1]) expect(useProjectsUi.getState().expanded[`list:${id}`]).toBe(true);
    expect(useProjectsUi.getState().filter).toEqual(NO_FILTER);
    expect(listRow(U1)).toHaveAttribute('data-located');
    await act(() => vi.advanceTimersByTimeAsync(4000));
    expect(listRow(U1)).not.toHaveAttribute('data-located');
  });

  it('Folder mode thì mở thư mục cha', async () => {
    useProjectsUi.setState({ folder: true });
    open('today');
    await locate(U1);
    expect(at).toBe(`/projects/list?scope=${T1}`);
    expect(listRow(U1)).toHaveAttribute('data-located');
  });

  it('mục ngoài vùng khóa thì ở lại Today và báo', async () => {
    useProjectsUi.setState({ lock: 's2' });
    open('today');
    await locate(U1);
    expect(at).toBe('/projects/today');
    expect(useFloatMessages.getState().items.at(-1)).toMatchObject({ highlight: 'warning', timeout: 5 });
  });
});
