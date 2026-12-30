/** Kéo thả trên Calendar để đổi ngày kết thúc. FullCalendar không kéo được trong jsdom nên lưới tháng được giả. */
import { MODULE_IDS } from '../../../shared/domain/modules';
import { fireEvent, render, screen } from '@testing-library/react';
import { act } from 'react';
import { MemoryRouter } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useSession } from '../../../shared/auth/session';
import { useFloatMessages } from '../../../shared/lib/floatMessage';
import { resetStore } from '../../../test/api';
import { undoMessage } from '../components/undo';
import { NO_FILTER } from '../domain/filter';
import { buildTree } from '../domain/tree';
import { useData } from '../store/data';
import { useProjectsUi } from '../store/ui';
import CalendarView from './CalendarView';

const month = vi.hoisted(() => ({ props: null as null | Record<string, never> }));
vi.mock('@fullcalendar/react', () => ({
  default: (props: Record<string, never>) => {
    month.props = props;
    return null;
  },
}));

const T1 = 's1-p1-e1-t1';
const U1 = `${T1}-u1`;
const item = (id: string) => useData.getState().items[id];
const set = (id: string, patch: object) =>
  useData.setState((s) => ({ items: { ...s.items, [id]: { ...s.items[id], ...patch } } }));
const show = () =>
  render(
    <MemoryRouter>
      <CalendarView tree={buildTree(useData.getState().items)} />
    </MemoryRouter>,
  );
type Props = {
  events: { id: string; editable: boolean }[];
  eventDrop: (info: { event: { id: string; start: Date }; revert: () => void }) => void;
};
const drop = (id: string, iso: string) => {
  const revert = vi.fn();
  act(() => (month.props as unknown as Props).eventDrop({ event: { id, start: new Date(`${iso}T00:00:00`) }, revert }));
  return revert;
};
const message = () => useFloatMessages.getState().items.at(-1)?.content;

beforeEach(() => {
  resetStore();
  useProjectsUi.setState({ filter: NO_FILTER, expanded: {}, lock: null });
  set(U1, { start: '2026-03-10', end: '2026-03-12' });
});

describe('Calendar kéo thả dạng Tháng', () => {
  it('đổi ngày kết thúc, giữ ngày bắt đầu, có Hoàn tác', () => {
    show();
    const revert = drop(U1, '2026-03-20');
    expect(revert).not.toHaveBeenCalled();
    expect(item(U1)).toMatchObject({ start: '2026-03-10', end: '2026-03-20' });
    const { undo, undoLast } = useData.getState();
    expect(undoMessage(undo!)).toBe(`Đã dời hạn “${item(U1).name}” sang 20/03.`);
    act(() => undoLast());
    expect(item(U1).end).toBe('2026-03-12');
  });

  it('thả trước ngày bắt đầu thì trả về và báo', () => {
    show();
    const revert = drop(U1, '2026-03-09');
    expect(revert).toHaveBeenCalled();
    expect(item(U1).end).toBe('2026-03-12');
    expect(message()).toContain('trước ngày bắt đầu');
  });

  it('mục cha chưa có ngày bắt đầu thì không đổi', () => {
    for (const id of Object.keys(useData.getState().items)) if (id.startsWith(`${T1}-`)) set(id, { start: undefined, end: '2026-03-12' });
    show();
    const revert = drop(T1, '2026-03-20');
    expect(revert).toHaveBeenCalled();
    expect(message()).toContain('chưa có ngày bắt đầu');
  });

  it('người chỉ xem không kéo được', () => {
    useSession.setState({ user: { id: 'u1', username: 'x', role: 'viewer', modules: [...MODULE_IDS] } });
    show();
    expect((month.props as unknown as Props).events.every((e) => e.editable === false)).toBe(true);
  });
});

describe('Calendar kéo thả dạng Tuần', () => {
  it('kéo hình tròn sang cột ngày khác', async () => {
    const { todayIso, addDays } = await import('../../../shared/lib/dates');
    const today = todayIso();
    set(U1, { start: addDays(today, -1), end: today });
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (this: Element) {
      const days = [...document.querySelectorAll('th[data-day]')];
      const i = days.indexOf(this);
      const x = i < 0 ? 0 : i * 100;
      return { x, y: 0, left: x, top: 0, width: 100, height: 40, right: x + 100, bottom: 40, toJSON: () => ({}) } as DOMRect;
    });
    HTMLElement.prototype.setPointerCapture = () => {};
    show();
    fireEvent.click(screen.getByRole('radio', { name: 'Tuần' }));
    const dot = document.querySelector<HTMLElement>(`[data-end="${U1}"]`)!;
    const from = 4 * 100 + 50;
    fireEvent.pointerDown(dot, { button: 0, pointerId: 1, clientX: from });
    fireEvent.pointerMove(dot, { pointerId: 1, clientX: from + 200 });
    expect(dot.style.transform).toContain('200px');
    fireEvent.pointerUp(dot, { pointerId: 1, clientX: from + 200 });
    expect(item(U1).end).toBe(addDays(today, 2));
  });
});
