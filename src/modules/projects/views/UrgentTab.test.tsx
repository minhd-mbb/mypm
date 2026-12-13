/** Tab Urgent của view Today. */
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation, useNavigate } from 'react-router';
import { beforeEach, describe, expect, it } from 'vitest';
import { resetStore, type FakeApi } from '../../../test/api';
import { NO_FILTER } from '../domain/filter';
import ProjectsModule from '../ProjectsModule';
import { useData } from '../store/data';
import { useProjectsUi } from '../store/ui';

const T1 = 's1-p1-e1-t1';
const U1 = `${T1}-u1`;
const U2 = `${T1}-u2`;
const U3 = `${T1}-u3`;
const U4 = `${T1}-u4`;
let api: FakeApi;
let at = '';
let back = () => {};

function Where() {
  const location = useLocation();
  const navigate = useNavigate();
  at = location.pathname + location.search;
  back = () => void navigate(-1);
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
const cards = () => [...document.querySelectorAll('li[data-item]')].map((li) => li.getAttribute('data-item'));
const card = async (id: string) => {
  await waitFor(() => expect(document.querySelector(`li[data-item="${id}"]`)).not.toBeNull());
  return within(document.querySelector<HTMLElement>(`li[data-item="${id}"]`)!);
};
const tab = async (label: RegExp) => within(await screen.findByRole('navigation', { name: 'Nhóm việc' })).getByRole('link', { name: label });

beforeEach(() => {
  api = resetStore();
  useProjectsUi.setState({ filter: NO_FILTER, expanded: {}, lock: null, focus: {}, folder: false });
  useData.setState((s) => ({
    items: Object.fromEntries(Object.entries(s.items).map(([id, item]) => [id, { ...item, urgent: false }])),
  }));
  set(U1, { urgent: true, status: 'todo', start: '2026-12-01', end: '2026-12-20' });
  set(U2, { urgent: true, status: 'todo', start: '2026-12-01', end: '2026-12-09' });
  set(U3, { urgent: true, status: 'done' });
  set(U4, { urgent: true, status: 'todo', start: undefined, end: undefined });
  api.today = ['s2'];
});

describe('tab của view Today', () => {
  it('mặc định là tab Today; mỗi tab ghi số việc', async () => {
    open('today');
    await card('s2');
    expect(await tab(/^Today \(1\)$/)).toHaveAttribute('aria-current', 'page');
    expect(await tab(/^Urgent \(3\)$/)).not.toHaveAttribute('aria-current');
    expect(cards()).toEqual(['s2']);
  });

  it('tab Urgent: mục đang bật cờ và chưa đóng, gần hạn trước, chưa có ngày cuối; không kéo đổi thứ tự', async () => {
    useProjectsUi.setState({ lock: 's2' });
    open('today');
    fireEvent.click(await tab(/Urgent/));
    await card(U2);
    expect(at).toBe('/projects/today?tab=urgent');
    expect(cards()).toEqual([U2, U1, U4]);
    expect((await card(U2)).queryByRole('button', { name: /Đổi thứ tự/ })).toBeNull();
    // Card dùng chung: ngày ở hai đầu, nút Check-in, xem trong Danh sách.
    expect(document.querySelector(`li[data-item="${U2}"] [data-end]`)).toHaveTextContent('09/12');
    expect((await card(U2)).getByRole('button', { name: `Xem trong Danh sách: ${name(U2)}` })).toBeInTheDocument();
  });

  it('nút Today trên card thêm, bỏ khỏi tab Today', async () => {
    open('today?tab=urgent');
    const button = (await card(U1)).getByRole('button', { name: `Today: ${name(U1)}` });
    expect(button).toHaveAttribute('aria-pressed', 'false');
    fireEvent.click(button);
    expect(button).toHaveAttribute('aria-pressed', 'true');
    await waitFor(() => expect(api.today).toEqual(['s2', U1]));
    expect(await tab(/^Today \(2\)$/)).toBeInTheDocument();
  });

  it('mở Chi tiết, sang Danh sách rồi quay lại vẫn ở tab Urgent', async () => {
    open('today?tab=urgent');
    fireEvent.click((await card(U1)).getByRole('button', { name: name(U1) }));
    expect(at).toBe(`/projects/today?item=${U1}&tab=urgent`);
    back();
    await waitFor(() => expect(at).toBe('/projects/today?tab=urgent'));
    fireEvent.click((await card(U1)).getByRole('button', { name: `Xem trong Danh sách: ${name(U1)}` }));
    await waitFor(() => expect(at).toBe('/projects/list'));
    back();
    await waitFor(() => expect(at).toBe('/projects/today?tab=urgent'));
    expect(await tab(/Urgent/)).toHaveAttribute('aria-current', 'page');
  });

  it('không có việc Urgent thì nói rõ', async () => {
    set(U1, { urgent: false });
    set(U2, { urgent: false });
    set(U4, { urgent: false });
    open('today?tab=urgent');
    expect(await screen.findByText('Không có việc Urgent')).toBeInTheDocument();
  });
});
