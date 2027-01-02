import { MODULE_IDS } from '../../../shared/domain/modules';
import { fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { resetStore } from '../../../test/api';
import { useSession } from '../../../shared/auth/session';
import { NO_FILTER } from '../domain/filter';
import { buildTree } from '../domain/tree';
import ProjectsModule from '../ProjectsModule';
import { useData } from '../store/data';
import { useProjectsUi } from '../store/ui';

const T1 = 's1-p1-e1-t1';
const [U1, U2, U3, U4] = [1, 2, 3, 4].map((n) => `${T1}-u${n}`);
const EPIC = 's1-p1-e1';
const open = async (scope: string) => {
  render(
    <MemoryRouter initialEntries={[`/projects/kanban?scope=${scope}`]}>
      <Routes>
        <Route path="/projects/*" element={<ProjectsModule />} />
      </Routes>
    </MemoryRouter>,
  );
};
const column = (status: string) => document.querySelector<HTMLElement>(`[data-column="${status}"]`)!;
const cards = (status: string) => [...column(status).querySelectorAll('[data-card]')].map((el) => el.getAttribute('data-card'));
const card = (id: string) => document.querySelector<HTMLElement>(`[data-card="${id}"]`)!;
const item = (id: string) => useData.getState().items[id];
const status = (id: string) => buildTree(useData.getState().items).byId[id].status;
/** Mỗi cột rộng 200px theo thứ tự trên màn hình; mỗi card cao 100px. */
const layout = () =>
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (this: Element) {
    const box = (x: number, y: number, width: number, height: number) =>
      ({ x, y, left: x, top: y, width, height, right: x + width, bottom: y + height, toJSON: () => ({}) }) as DOMRect;
    const columns = [...document.querySelectorAll('[data-column]')];
    const owner = this.closest('[data-column]');
    const x = owner ? columns.indexOf(owner) * 200 : 0;
    if (this.hasAttribute('data-column')) return box(x, 0, 200, 1000);
    if (this.hasAttribute('data-card')) {
      return box(x, [...owner!.querySelectorAll('[data-card]')].indexOf(this) * 100, 200, 100);
    }
    return box(0, 0, 0, 0);
  });
const COLUMN_X = { todo: 100, in_progress: 300, pending: 500, done: 700, cancelled: 900 };
function drag(id: string, x: number, y = 50) {
  fireEvent.pointerDown(card(id), { button: 0, clientX: 0, clientY: 0, pointerType: 'mouse' });
  fireEvent.pointerMove(card(id), { clientX: x, clientY: y });
  fireEvent.pointerUp(card(id), { clientX: x, clientY: y });
}

beforeEach(() => {
  resetStore();
  useProjectsUi.setState({ expanded: {}, focus: {}, filter: NO_FILTER, lock: null });
  for (const id of [U1, U2, U3, U4]) useData.getState().update(id, { status: 'todo' });
  HTMLElement.prototype.setPointerCapture = () => {};
});

describe('Kanban: đang xem cấp nào', () => {
  it.each([
    ['', 'Thẻ: cấp Space'],
    [T1, 'Thẻ: cấp Subtask'],
  ])('phạm vi "%s" thì báo %s', async (scope, text) => {
    await open(scope);
    expect(await screen.findByText(new RegExp(`^${text}`))).toBeInTheDocument();
  });
});

describe('Kanban: cột không có card', () => {
  it('thu lại còn dải hẹp ghi số 0; cột Hôm nay không thu', async () => {
    await open(T1);
    await screen.findByRole('button', { name: item(U1).name });
    expect(column('done')).toHaveAttribute('data-collapsed');
    expect(column('done')).toHaveClass('w-11');
    expect(column('done')).toHaveTextContent('0');
    expect(column('todo')).not.toHaveAttribute('data-collapsed');
    expect(column('today')).not.toHaveAttribute('data-collapsed');
  });

  it('kéo card tới thì mở rộng, kéo đi thì thu lại, thả vào vẫn đổi trạng thái', async () => {
    layout();
    await open(T1);
    await screen.findByRole('button', { name: item(U1).name });
    fireEvent.pointerDown(card(U2), { button: 0, clientX: 0, clientY: 0, pointerType: 'mouse' });
    fireEvent.pointerMove(card(U2), { clientX: COLUMN_X.done, clientY: 50 });
    expect(column('done')).not.toHaveAttribute('data-collapsed');
    fireEvent.pointerMove(card(U2), { clientX: COLUMN_X.cancelled, clientY: 50 });
    expect(column('done')).toHaveAttribute('data-collapsed');
    fireEvent.pointerUp(card(U2), { clientX: COLUMN_X.cancelled, clientY: 50 });
    expect(item(U2).status).toBe('cancelled');
    expect(column('cancelled')).not.toHaveAttribute('data-collapsed');
  });

  it('card đang xem được tô sáng', async () => {
    await open(T1);
    await userEvent.click(await screen.findByRole('button', { name: item(U1).name }));
    expect(card(U1)).toHaveAttribute('aria-current', 'true');
    expect(card(U2)).not.toHaveAttribute('aria-current');
  });

  it('chỉ card đang kéo mới đổ bóng', async () => {
    await open(T1);
    await screen.findByRole('button', { name: item(U1).name });
    expect(card(U1).className).not.toMatch(/\bshadow/);
  });
});

describe('Kanban', () => {
  it('5 cột trạng thái và cột Today; card là cấp ngay dưới node đang chọn, theo Rank', async () => {
    await open(T1);
    await screen.findByRole('button', { name: item(U1).name });
    expect([...document.querySelectorAll('[data-column]')].map((c) => c.getAttribute('data-column'))).toEqual([
      'todo', 'in_progress', 'pending', 'done', 'cancelled', 'today',
    ]);
    expect(cards('todo')).toEqual([U1, U2, U3, U4]);
    expect(card(T1)).toBeNull();
  });

  it('Epic thì card là Task; node không có cấp dưới thì báo trống', async () => {
    await open(EPIC);
    await screen.findByRole('button', { name: item(T1).name });
    expect(document.querySelectorAll('[data-card]')).toHaveLength(buildTree(useData.getState().items).byId[EPIC].childIds.length);
    expect(card(U1)).toBeNull();
  });

  it('Subtask: không có cấp dưới', async () => {
    await open(U1);
    expect(await screen.findByText('Mục này không có cấp dưới')).toBeInTheDocument();
  });

  it('kéo card sang cột khác đổi trạng thái; trong cột đổi Rank; bấm tên mở chi tiết', async () => {
    layout();
    await open(T1);
    await screen.findByRole('button', { name: item(U1).name });
    drag(U2, COLUMN_X.done);
    expect(item(U2).status).toBe('done');
    expect(cards('done')).toEqual([U2]);
    // Thả lên trên card đầu cột To Do.
    drag(U4, COLUMN_X.todo, 10);
    expect(cards('todo')).toEqual([U4, U1, U3]);
    expect(item(U4).status).toBe('todo');
    await userEvent.click(screen.getByRole('button', { name: item(U1).name }));
    expect(await screen.findByRole('dialog')).toBeInTheDocument();
  });

  it('bàn phím trên tay nắm: trái phải đổi cột, lên xuống đổi Rank', async () => {
    await open(T1);
    await screen.findByRole('button', { name: item(U1).name });
    const handle = () => within(card(U2)).getByRole('button', { name: `Di chuyển ${item(U2).name}` });
    handle().focus();
    await userEvent.keyboard('{ArrowUp}');
    expect(cards('todo')).toEqual([U2, U1, U3, U4]);
    handle().focus();
    await userEvent.keyboard('{ArrowRight}');
    expect(item(U2).status).toBe('in_progress');
  });

  it('card có cấp dưới chỉ thả được To Do, Cancelled và phải xác nhận', async () => {
    layout();
    await open(EPIC);
    await screen.findByRole('button', { name: item(T1).name });
    const before = status(T1);
    drag(T1, COLUMN_X.done);
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(status(T1)).toBe(before);
    drag(T1, COLUMN_X.cancelled);
    await userEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Chuyển' }));
    expect(status(T1)).toBe('cancelled');
  });

  it('đang kéo card có cấp dưới thì cột không nhận bị mờ', async () => {
    layout();
    await open(EPIC);
    await screen.findByRole('button', { name: item(T1).name });
    fireEvent.pointerDown(card(T1), { button: 0, clientX: 0, clientY: 0, pointerType: 'mouse' });
    fireEvent.pointerMove(card(T1), { clientX: 300, clientY: 50 });
    expect(column('in_progress')).toHaveAttribute('data-blocked');
    expect(column('cancelled')).not.toHaveAttribute('data-blocked');
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(column('in_progress')).not.toHaveAttribute('data-blocked');
  });

  it('người chỉ xem không kéo được', async () => {
    useSession.setState({ user: { id: 'u1', username: 'x', role: 'viewer', modules: [...MODULE_IDS] } });
    layout();
    await open(T1);
    await screen.findByRole('button', { name: item(U1).name });
    expect(screen.queryByRole('button', { name: /^Di chuyển / })).toBeNull();
    drag(U2, COLUMN_X.done);
    expect(item(U2).status).toBe('todo');
  });
});
