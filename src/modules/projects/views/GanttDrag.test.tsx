import { fireEvent, render } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { beforeEach, describe, expect, it } from 'vitest';
import { resetStore } from '../../../test/api';
import { useDisplay } from '../../../shared/lib/display';
import { addDays } from '../../../shared/lib/dates';
import { NO_FILTER } from '../domain/filter';
import { buildTree, resizeSubtree, shiftSubtree } from '../domain/tree';
import { useData } from '../store/data';
import { useProjectsUi } from '../store/ui';
import { GanttView } from './GanttView';

const EPIC = 's1-p1-e1';
const TASK = `${EPIC}-t3`;
/** Độ rộng một ngày ở mức zoom Tuần. */
const DAY = 14;

const show = () =>
  render(
    <MemoryRouter initialEntries={[`/projects/gantt?scope=${EPIC}`]}>
      <GanttView />
    </MemoryRouter>,
  );
const bar = (container: HTMLElement, id: string) => container.querySelector<HTMLElement>(`[data-bar="${id}"]`)!;
const node = (id: string) => buildTree(useData.getState().items).byId[id];
function drag(el: Element, days: number) {
  fireEvent.pointerDown(el, { button: 0, clientX: 500, pointerType: 'mouse' });
  fireEvent.pointerMove(el, { clientX: 500 + days * DAY });
  fireEvent.pointerUp(el, { clientX: 500 + days * DAY });
}

beforeEach(() => {
  resetStore();
  useProjectsUi.setState({ expanded: {}, filter: NO_FILTER });
  // jsdom chưa có bắt con trỏ.
  HTMLElement.prototype.setPointerCapture = () => {};
});

describe('kéo trên Gantt', () => {
  it('thanh mục cha có hai mép để kéo', () => {
    const { container } = show();
    expect(bar(container, TASK).querySelectorAll('[data-handle]')).toHaveLength(2);
  });

  it.each(['start', 'end'] as const)('kéo mép %s của mục cha thì co giãn cấp dưới và có Hoàn tác', (side) => {
    const before = useData.getState().items;
    const { start, end } = node(TASK);
    const { container } = show();
    drag(bar(container, TASK).querySelector(`[data-handle="${side}"]`)!, 4);
    const expected =
      side === 'start' ? resizeSubtree(before, TASK, addDays(start!, 4), end) : resizeSubtree(before, TASK, start, addDays(end!, 4));
    expect(useData.getState().items).toEqual(expected);
    expect(useData.getState().undo?.kind).toBe('dates');
  });

  it('đang kéo thì thanh mục con xem trước', () => {
    useProjectsUi.setState({ expanded: { [`gantt:${TASK}`]: true } });
    const { container } = show();
    const child = bar(container, `${TASK}-u1`);
    const width = child.style.width;
    const handle = bar(container, TASK).querySelector('[data-handle="end"]')!;
    fireEvent.pointerDown(handle, { button: 0, clientX: 500, pointerType: 'mouse' });
    fireEvent.pointerMove(handle, { clientX: 500 + 60 * DAY });
    expect(child.style.width).not.toBe(width);
    expect(useData.getState().undo).toBeNull();
  });

  it('kéo thân thanh vẫn dời cả nhánh, không có Hoàn tác', () => {
    const before = useData.getState().items;
    const { container } = show();
    drag(bar(container, TASK), 3);
    expect(useData.getState().items).toEqual(shiftSubtree(before, TASK, 3));
    expect(useData.getState().undo).toBeNull();
  });
});

describe('Gantt khi đang phóng to', () => {
  it('quãng kéo tính theo cỡ trang: kéo 4 ngày trên màn hình 150% vẫn là 4 ngày', () => {
    useDisplay.setState({ zoom: 1.5 });
    const { container } = show();
    const start = node(TASK).start!;
    drag(bar(container, TASK), 4 * 1.5);
    expect(node(TASK).start).toBe(addDays(start, 4));
    useDisplay.setState({ zoom: 1 });
  });
});
