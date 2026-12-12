import { fireEvent, render } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { beforeEach, describe, expect, it } from 'vitest';
import { resetStore } from '../../../test/api';
import { addDays } from '../../../shared/lib/dates';
import { NO_FILTER } from '../domain/filter';
import { withDates } from '../domain/tree';
import { useData } from '../store/data';
import { useProjectsUi } from '../store/ui';
import { GanttView } from './GanttView';

const T1 = 's1-p1-e1-t1';
const [U1, U2] = [`${T1}-u1`, `${T1}-u2`];
/** Độ rộng một ngày ở mức zoom Tuần. */
const DAY = 14;

const show = () =>
  render(
    <MemoryRouter initialEntries={[`/projects/gantt?scope=${T1}`]}>
      <GanttView />
    </MemoryRouter>,
  );
const set = (id: string, start?: string, end?: string) => {
  const items = useData.getState().items;
  useData.setState({ items: { ...items, [id]: withDates(items[id], start, end) } });
};
const item = (id: string) => useData.getState().items[id];
const q = (selector: string) => document.querySelector<HTMLElement>(selector);
const track = (id: string) => q(`[data-track="${id}"]`)!;
const badge = (id: string) => q(`[data-badge="${id}"]`)!;
function drag(el: Element, days: number) {
  fireEvent.pointerDown(el, { button: 0, clientX: 500, pointerType: 'mouse' });
  fireEvent.pointerMove(el, { clientX: 500 + days * DAY });
  fireEvent.pointerUp(el, { clientX: 500 + days * DAY });
}

beforeEach(() => {
  resetStore();
  useProjectsUi.setState({ expanded: {}, filter: NO_FILTER, lock: null });
  HTMLElement.prototype.setPointerCapture = () => {};
});

describe('Gantt với mục thiếu ngày', () => {
  it('thiếu cả hai: có dòng, không thanh, không huy hiệu', () => {
    set(U1);
    show();
    expect(q(`[data-reorder-row="${U1}"]`)).not.toBeNull();
    expect(q(`[data-bar="${U1}"]`)).toBeNull();
    expect(badge(U1)).toBeNull();
    expect(document.body.innerHTML).not.toContain('NaN');
  });

  it('thiếu một: huy hiệu tròn tại ngày đang có, không có thanh', () => {
    set(U1, undefined, '2026-10-10');
    set(U2, '2026-10-10');
    show();
    expect(q(`[data-bar="${U1}"]`)).toBeNull();
    expect(badge(U1)).toHaveAccessibleName(expect.stringContaining('kết thúc 10/10/2026'));
    expect(badge(U2)).toHaveAccessibleName(expect.stringContaining('bắt đầu 10/10/2026'));
    expect(badge(U1).style.left).toBe(badge(U2).style.left);
  });

  it('bấm dòng trống tạo ngày kết thúc tại ngày được bấm; kéo huy hiệu sang trái tạo ngày bắt đầu', () => {
    set(U1);
    show();
    // Khung thời gian bắt đầu ở x = 0 trong jsdom.
    fireEvent.click(track(U1), { clientX: 30 * DAY + 3 });
    const end = item(U1).end!;
    expect(item(U1)).not.toHaveProperty('start');
    // Đã có ngày thì dòng không còn nhận bấm.
    expect(track(U1)).toBeNull();
    drag(badge(U1), -4);
    expect(item(U1)).toMatchObject({ start: addDays(end, -4), end });
    expect(q(`[data-bar="${U1}"]`)).not.toBeNull();
    expect(badge(U1)).toBeNull();
  });

  it('kéo huy hiệu về phía kia thì dời ngày đang có', () => {
    set(U1, undefined, '2026-10-10');
    set(U2, '2026-10-10');
    show();
    drag(badge(U1), 3);
    expect(item(U1)).toMatchObject({ end: '2026-10-13' });
    expect(item(U1)).not.toHaveProperty('start');
    drag(badge(U2), 3);
    expect(item(U2)).toMatchObject({ start: '2026-10-10', end: '2026-10-13' });
  });

  it('đang kéo thì có khung xem trước và huy hiệu vẫn còn; Esc bỏ', () => {
    set(U1, undefined, '2026-10-10');
    show();
    fireEvent.pointerDown(badge(U1), { button: 0, clientX: 500, pointerType: 'mouse' });
    fireEvent.pointerMove(badge(U1), { clientX: 500 - 2 * DAY });
    expect(q('[data-preview]')!.style.width).toBe(`${3 * DAY}px`);
    expect(badge(U1)).not.toBeNull();
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(q('[data-preview]')).toBeNull();
    expect(item(U1)).not.toHaveProperty('start');
  });

  it('mục cha không tạo ngày bằng cách bấm; cảm ứng cũng không', () => {
    for (let n = 1; n <= 4; n++) set(`${T1}-u${n}`);
    show();
    expect(track(T1)).toBeNull();
    // jsdom không có `pointerType` trên sự kiện chuột nên gắn thêm.
    fireEvent(track(U1), Object.assign(new MouseEvent('click', { bubbles: true, clientX: 100 }), { pointerType: 'touch' }));
    expect(item(U1)).not.toHaveProperty('end');
  });
});
