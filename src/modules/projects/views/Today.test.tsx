/** Today: nút ở Chi tiết, view riêng, cột ở Kanban. */
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { resetStore, type FakeApi } from '../../../test/api';
import { useFloatMessages } from '../../../shared/lib/floatMessage';
import { NO_FILTER } from '../domain/filter';
import ProjectsModule from '../ProjectsModule';
import { useData } from '../store/data';
import { useProjectsUi } from '../store/ui';

const EPIC = 's1-p1-e1';
const T1 = `${EPIC}-t1`;
const U1 = `${T1}-u1`;
let api: FakeApi;

const open = (path: string) =>
  render(
    <MemoryRouter initialEntries={[`/projects/${path}`]}>
      <Routes>
        <Route path="/projects/*" element={<ProjectsModule />} />
      </Routes>
    </MemoryRouter>,
  );
const name = (id: string) => useData.getState().items[id].name;
const column = (key: string) => document.querySelector<HTMLElement>(`[data-column="${key}"]`)!;
const cards = (key: string) => [...column(key).querySelectorAll('[data-card], [data-today-card]')].map(
    (el) => el.getAttribute('data-card') ?? el.getAttribute('data-today-card'),
  );

beforeEach(() => {
  api = resetStore();
  useProjectsUi.setState({ filter: NO_FILTER, expanded: {}, lock: null });
});

describe('nút Today ở Chi tiết', () => {
  it('bật tắt và lưu ngay; không đổi mục con', async () => {
    open(`list?scope=${EPIC}&item=${T1}`);
    const button = await screen.findByRole('button', { name: 'Hôm nay' });
    expect(button).toHaveAttribute('aria-pressed', 'false');
    fireEvent.click(button);
    expect(button).toHaveAttribute('aria-pressed', 'true');
    await waitFor(() => expect(api.today).toEqual([T1]));
    fireEvent.click(button);
    await waitFor(() => expect(api.today).toEqual([]));
  });

  it('lưu lỗi thì trả dấu về như cũ và báo', async () => {
    api.todayFails = true;
    open(`list?scope=${EPIC}&item=${T1}`);
    const button = await screen.findByRole('button', { name: 'Hôm nay' });
    fireEvent.click(button);
    await waitFor(() => expect(button).toHaveAttribute('aria-pressed', 'false'));
    expect(useFloatMessages.getState().items.at(-1)).toMatchObject({ highlight: 'error', timeout: 5 });
  });
});

describe('view Today', () => {
  it('liệt kê mọi mục đã đánh dấu, không theo phạm vi; chưa xong đứng trước; bỏ được dấu', async () => {
    useData.setState((s) => ({ items: { ...s.items, [U1]: { ...s.items[U1], status: 'done' } } }));
    api.today = [U1, 's2'];
    open(`today?scope=${EPIC}`);
    await waitFor(() => expect(document.querySelector('tr[data-item]')).not.toBeNull());
    const list = screen.getByRole('table', { name: 'Việc hôm nay' });
    const rows = [...list.querySelectorAll<HTMLElement>('tr[data-item]')];
    expect(rows.map((row) => row.getAttribute('data-item'))).toEqual(['s2', U1]);
    fireEvent.click(within(rows[0]).getByRole('button', { name: `Bỏ khỏi Hôm nay: ${name('s2')}` }));
    await waitFor(() => expect(api.today).toEqual([U1]));
  });

  const order = () => [...document.querySelectorAll('tr[data-item]')].map((el) => el.getAttribute('data-item'));
  const card = async (id: string) => {
    await waitFor(() => expect(document.querySelector(`tr[data-item="${id}"]`)).not.toBeNull());
    return within(document.querySelector<HTMLElement>(`tr[data-item="${id}"]`)!);
  };

  it('giữ thứ tự ưu tiên đã lưu; mũi tên ở tay nắm đổi thứ tự và lưu', async () => {
    api.today = [EPIC, 's2', 's1-p1'];
    open('today');
    await card(EPIC);
    expect(order()).toEqual([EPIC, 's2', 's1-p1']);
    fireEvent.keyDown((await card(EPIC)).getByRole('button', { name: `Đổi thứ tự ${name(EPIC)}` }), { key: 'ArrowDown' });
    expect(order()).toEqual(['s2', EPIC, 's1-p1']);
    await waitFor(() => expect(api.today).toEqual(['s2', EPIC, 's1-p1']));
  });

  it('lưu thứ tự lỗi thì trả về như cũ', async () => {
    api.today = [EPIC, 's2'];
    open('today');
    const handle = (await card(EPIC)).getByRole('button', { name: `Đổi thứ tự ${name(EPIC)}` });
    api.todayFails = true;
    fireEvent.keyDown(handle, { key: 'ArrowDown' });
    await waitFor(() => expect(order()).toEqual([EPIC, 's2']));
    expect(useFloatMessages.getState().items.at(-1)).toMatchObject({ highlight: 'error' });
  });

  it('dòng có nút Check-in; mở cấp dưới ngay tại dòng, mỗi dòng con cũng check-in được', async () => {
    api.today = [T1];
    open('today');
    const main = await card(T1);
    expect(main.getByRole('button', { name: `Check-in ${name(T1)}` })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: name(U1) })).not.toBeInTheDocument();
    fireEvent.click(main.getByRole('button', { name: 'Cấp dưới' }));
    const child = within(document.querySelector<HTMLElement>(`tr[data-sub="${U1}"]`)!);
    expect(child.getByRole('button', { name: name(U1) })).toBeInTheDocument();
    expect(child.getByRole('button', { name: `Check-in ${name(U1)}` })).toBeInTheDocument();
    // Bấm chỗ trống của dòng cũng đóng lại.
    fireEvent.click(document.querySelector(`tr[data-item="${T1}"]`)!);
    expect(screen.queryByRole('button', { name: name(U1) })).not.toBeInTheDocument();
  });

  it('chưa đánh dấu gì thì hướng dẫn', async () => {
    open('today');
    expect(await screen.findByText('Chưa có việc nào cho hôm nay')).toBeInTheDocument();
  });

  it('bấm tên mở Chi tiết của mục ngoài vùng khóa', async () => {
    useProjectsUi.setState({ lock: 's2' });
    api.today = [U1];
    open('today');
    fireEvent.click(await screen.findByRole('button', { name: name(U1) }));
    expect(await screen.findByDisplayValue(name(U1))).toBeInTheDocument();
  });
});

describe('cột Today ở Kanban', () => {
  it('có mọi mục đã đánh dấu, kể cả khi node không có cấp dưới; nút × bỏ dấu', async () => {
    api.today = ['s2'];
    open(`kanban?scope=${U1}`);
    await waitFor(() => expect(cards('today')).toEqual(['s2']));
    fireEvent.click(within(column('today')).getByRole('button', { name: `Bỏ khỏi Hôm nay: ${name('s2')}` }));
    await waitFor(() => expect(cards('today')).toEqual([]));
  });

  it('kéo card vào cột Today thì đánh dấu, trạng thái không đổi', async () => {
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (this: Element) {
      const columns = [...document.querySelectorAll('[data-column]')];
      const owner = this.closest('[data-column]');
      const x = owner ? columns.indexOf(owner) * 200 : 0;
      const [width, height] = this.hasAttribute('data-column') ? [200, 1000] : this.hasAttribute('data-card') ? [200, 100] : [0, 0];
      return { x, y: 0, left: x, top: 0, width, height, right: x + width, bottom: height, toJSON: () => ({}) } as DOMRect;
    });
    open(`kanban?scope=${T1}`);
    const before = useData.getState().items[U1].status;
    const card = document.querySelector<HTMLElement>(`[data-card="${U1}"]`)!;
    card.setPointerCapture = () => {};
    const from = [...document.querySelectorAll('[data-column]')].indexOf(card.closest('[data-column]')!) * 200 + 100;
    fireEvent.pointerDown(card, { button: 0, pointerId: 1, clientX: from, clientY: 50 });
    fireEvent.pointerMove(card, { pointerId: 1, clientX: 1100, clientY: 50 });
    fireEvent.pointerUp(card, { pointerId: 1, clientX: 1100, clientY: 50 });
    await waitFor(() => expect(cards('today')).toEqual([U1]));
    expect(cards(before)).toContain(U1);
    expect(useData.getState().items[U1].status).toBe(before);
  });
});
