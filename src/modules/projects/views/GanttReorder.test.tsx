import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { resetStore } from '../../../test/api';
import { NO_FILTER } from '../domain/filter';
import { useData } from '../store/data';
import { useProjectsUi } from '../store/ui';
import { GanttView } from './GanttView';

const EPIC = 's1-p1-e1';
const T1 = `${EPIC}-t1`;
// Bốn Subtask của T1 theo ngày bắt đầu: U2, U4, U1, U3.
const [U1, U2, U3, U4] = [1, 2, 3, 4].map((n) => `${T1}-u${n}`);

const show = (scope = T1) =>
  render(
    <MemoryRouter initialEntries={[`/projects/gantt?scope=${scope}`]}>
      <GanttView />
    </MemoryRouter>,
  );
const rowEl = (id: string) => document.querySelector<HTMLElement>(`[data-reorder-row="${id}"]`)!;
const rowIds = () => [...document.querySelectorAll('[data-reorder-row]')].map((el) => el.getAttribute('data-reorder-row'));
const handle = (id: string) => within(rowEl(id)).getByRole('button', { name: /^Đổi thứ tự / });
const stored = (key: string) => useProjectsUi.getState().order[key];
/** Mỗi dòng cao 40px, dòng đầu bắt đầu ở y = 100. */
const layout = () =>
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (this: Element) {
    if (this.hasAttribute('data-reorder-area')) {
      return { x: 0, y: 0, top: 0, bottom: 1000, left: 0, right: 1000, width: 1000, height: 1000, toJSON: () => ({}) };
    }
    const index = rowIds().indexOf(this.getAttribute('data-reorder-row'));
    const top = 100 + Math.max(index, 0) * 40;
    return { x: 0, y: top, top, bottom: top + 40, left: 0, right: 100, width: 100, height: 40, toJSON: () => ({}) };
  });
const center = (index: number) => 120 + index * 40;

beforeEach(() => {
  resetStore();
  useProjectsUi.setState({ expanded: {}, focus: {}, order: {}, filter: NO_FILTER });
  HTMLElement.prototype.setPointerCapture = () => {};
});

describe('Gantt: tay nắm đổi thứ tự', () => {
  it('tay nắm ở cột Tên; mục duy nhất cùng cha đang hiện thì không có', () => {
    show();
    expect(rowIds()).toEqual([T1, U2, U4, U1, U3]);
    expect(within(rowEl(T1)).queryByRole('button', { name: /^Đổi thứ tự / })).not.toBeInTheDocument();
    expect(handle(U1)).toHaveAccessibleName(`Đổi thứ tự ${useData.getState().items[U1].name}`);
  });

  it('mũi tên dời mục một chỗ và lưu thứ tự; ở đầu thì không lưu', async () => {
    show();
    handle(U1).focus();
    await userEvent.keyboard('{ArrowUp}');
    expect(rowIds()).toEqual([T1, U2, U1, U4, U3]);
    expect(stored(T1)).toEqual([U2, U1, U4, U3]);
    expect(handle(U1)).toHaveFocus();
    handle(U2).focus();
    await userEvent.keyboard('{ArrowUp}');
    expect(stored(T1)).toEqual([U2, U1, U4, U3]);
  });

  it('kéo bằng chuột thả giữa hai dòng, có vạch thả', () => {
    layout();
    show();
    fireEvent.pointerDown(handle(U3), { button: 0, clientY: center(4), pointerType: 'mouse' });
    fireEvent.pointerMove(handle(U3), { clientY: 150 });
    expect(rowEl(U2)).toHaveAttribute('data-drop', 'top');
    expect(rowEl(U2).querySelector('[data-drop-line="top"]')).not.toBeNull();
    fireEvent.pointerUp(handle(U3), { clientY: 150 });
    expect(rowIds()).toEqual([T1, U3, U2, U4, U1]);
    expect(stored(T1)).toEqual([U3, U2, U4, U1]);
    expect(document.querySelector('[data-drop]')).toBeNull();
  });

  it('thả ngoài khung bảng thì không đổi thứ tự', () => {
    layout();
    show();
    fireEvent.pointerDown(handle(U3), { button: 0, clientY: center(4), pointerType: 'mouse' });
    fireEvent.pointerMove(handle(U3), { clientY: -40 });
    expect(document.querySelector('[data-drop]')).toBeNull();
    fireEvent.pointerUp(handle(U3), { clientY: -40 });
    expect(stored(T1)).toBeUndefined();
  });

  it('Esc khi đang kéo thì không đổi gì', () => {
    layout();
    show();
    fireEvent.pointerDown(handle(U3), { button: 0, clientY: center(4), pointerType: 'mouse' });
    fireEvent.pointerMove(handle(U3), { clientY: 150 });
    fireEvent.keyDown(window, { key: 'Escape' });
    fireEvent.pointerUp(handle(U3), { clientY: 150 });
    expect(stored(T1)).toBeUndefined();
  });

  it('kéo thanh theo chiều ngang vẫn đổi ngày, không đổi thứ tự đã lưu', () => {
    useProjectsUi.setState({ order: { [T1]: [U3, U1] } });
    const { container } = show();
    const before = useData.getState().items[U3].start;
    const bar = container.querySelector<HTMLElement>(`[data-bar="${U3}"]`)!;
    fireEvent.pointerDown(bar, { button: 0, clientX: 500, pointerType: 'mouse' });
    fireEvent.pointerUp(bar, { clientX: 500 + 3 * 14 });
    expect(useData.getState().items[U3].start).not.toBe(before);
    expect(stored(T1)).toEqual([U3, U1]);
    expect(rowIds()).toEqual([T1, U3, U1, U2, U4]);
  });
});

describe('Gantt: nút Đặt lại thứ tự', () => {
  it('có nút; bật khi có thứ tự tự xếp', () => {
    show();
    expect(screen.getByRole('button', { name: 'Đặt lại thứ tự' })).toBeDisabled();
    cleanup();
    useProjectsUi.setState({ order: { [T1]: [U3] } });
    show();
    expect(screen.getByRole('button', { name: 'Đặt lại thứ tự' })).toBeEnabled();
  });
});
