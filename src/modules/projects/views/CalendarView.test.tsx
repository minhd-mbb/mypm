/** Calendar: ngày kết thúc của các mục trong phạm vi, dạng Tháng và dạng Tuần. */
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router';
import { beforeEach, describe, expect, it } from 'vitest';
import { addDays, todayIso } from '../../../shared/lib/dates';
import { resetStore } from '../../../test/api';
import { NO_FILTER } from '../domain/filter';
import ProjectsModule from '../ProjectsModule';
import { useData } from '../store/data';
import { useProjectsUi } from '../store/ui';

const EPIC = 's1-p1-e1';
const T1 = `${EPIC}-t1`;
const U1 = `${T1}-u1`;
const TODAY = todayIso();

/** Chỉ U1 (hôm nay) và một mục ở Epic khác (ngày mai) có ngày kết thúc; U1 không có ngày thì ẩn. */
const only = (ends: Record<string, string>) =>
  useData.setState((s) => ({
    items: Object.fromEntries(
      Object.entries(s.items).map(([id, item]) => [id, { ...item, start: undefined, end: ends[id] }]),
    ),
  }));
const open = (scope?: string) =>
  render(
    <MemoryRouter initialEntries={[`/projects/calendar${scope ? `?scope=${scope}` : ''}`]}>
      <Routes>
        <Route path="/projects/*" element={<ProjectsModule />} />
      </Routes>
    </MemoryRouter>,
  );
const name = (id: string) => useData.getState().items[id].name;
const badges = () => [...document.querySelectorAll('[data-end]')].map((el) => el.getAttribute('data-end'));
const tree = () => screen.getAllByRole('navigation', { name: 'Phạm vi dự án' })[0];

beforeEach(() => {
  resetStore();
  useProjectsUi.setState({ filter: NO_FILTER, expanded: {}, lock: null });
});

describe('Calendar theo ngày kết thúc', () => {
  it('tháng: mỗi mục có ngày kết thúc một badge, chỉ trong phạm vi đang chọn', async () => {
    only({ [U1]: TODAY, [T1]: TODAY });
    open(U1);
    await waitFor(() => expect(badges()).toEqual([U1]), { timeout: 4000 });
  });

  it('tháng: gồm cả node đang chọn và cấp dưới; bấm badge mở Chi tiết', async () => {
    only({ [U1]: TODAY });
    open(EPIC);
    await waitFor(() => expect(badges().length).toBeGreaterThan(0), { timeout: 4000 });
    expect(badges()).toContain(U1);
    fireEvent.click(document.querySelector<HTMLElement>(`[data-end="${U1}"]`)!);
    expect(await screen.findByDisplayValue(name(U1))).toBeInTheDocument();
  });

  it('tuần: danh sách mục bên trái, hình tròn ở cột ngày kết thúc; ngoài khung thì không hiện', () => {
    only({ [U1]: addDays(TODAY, 2), [`${T1}-u2`]: addDays(TODAY, 30) });
    open(T1);
    fireEvent.click(screen.getByRole('radio', { name: 'Tuần' }));
    const rows = screen.getAllByRole('row').slice(1);
    const own = rows.find((row) => row.textContent?.includes(name(U1)))!;
    expect(own).toBeDefined();
    const dot = own.querySelector(`[data-end="${U1}"]`)!;
    expect(dot.closest('td')).toHaveAttribute('data-day', addDays(TODAY, 2));
    expect(badges()).not.toContain(`${T1}-u2`);
  });

  it('lọc trạng thái áp dụng; không có gì thì báo', () => {
    only({});
    open(T1);
    fireEvent.click(screen.getByRole('radio', { name: 'Tuần' }));
    expect(screen.getByText('Không có mục nào đến hạn')).toBeInTheDocument();
  });

  it('cây bên trái mở tới Task', () => {
    open(T1);
    expect(within(tree()).getByRole('button', { name: name(T1) })).toBeInTheDocument();
  });
});

describe('Calendar: hàng công cụ và thanh việc', () => {
  const month = () => {
    const now = new Date();
    return `tháng ${now.getMonth() + 1} năm ${now.getFullYear()}`;
  };

  it('dạng Tháng: tên tháng, Hôm nay và nút sang tháng nằm ở hàng công cụ', async () => {
    only({ [U1]: TODAY });
    open(T1);
    const title = await screen.findByRole('heading', { level: 2, name: new RegExp(month(), 'i') });
    fireEvent.click(screen.getByRole('button', { name: 'Tháng sau' }));
    await waitFor(() => expect(title).not.toHaveTextContent(new RegExp(month(), 'i')));
    fireEvent.click(screen.getByRole('button', { name: 'Hôm nay' }));
    await waitFor(() => expect(title).toHaveTextContent(new RegExp(month(), 'i')));
    fireEvent.click(screen.getByRole('button', { name: 'Tháng trước' }));
    await waitFor(() => expect(title).not.toHaveTextContent(new RegExp(month(), 'i')));
  });

  it('dạng Tuần không có nút sang tháng', () => {
    only({ [U1]: TODAY });
    open(T1);
    fireEvent.click(screen.getByRole('radio', { name: 'Tuần' }));
    expect(screen.queryByRole('button', { name: 'Tháng sau' })).not.toBeInTheDocument();
  });

  it('thanh của Subtask bỏ nhãn cấp; mục đang xem được viền', async () => {
    only({ [U1]: TODAY, [T1]: TODAY });
    open(T1);
    await waitFor(() => expect(badges()).toHaveLength(2), { timeout: 4000 });
    const bar = (id: string) => document.querySelector<HTMLElement>(`[data-end="${id}"]`)!;
    expect(bar(U1)).not.toHaveTextContent('Subtask');
    expect(bar(T1)).toHaveTextContent('T');
    fireEvent.click(bar(U1));
    await waitFor(() => expect(bar(U1)).toHaveAttribute('aria-current', 'true'));
    expect(bar(U1)).toHaveClass('outline-primary');
    expect(bar(T1)).not.toHaveAttribute('aria-current');
  });
});

describe('Calendar: gợi ý', () => {
  it('focus vào mục ở dạng Tuần thì hiện tên, ngày, trạng thái', async () => {
    only({ [U1]: TODAY });
    open(T1);
    fireEvent.click(screen.getByRole('radio', { name: 'Tuần' }));
    const badge = document.querySelector<HTMLElement>(`[data-end="${U1}"]`)!;
    act(() => badge.focus());
    expect(await screen.findByRole('tooltip')).toHaveTextContent(badge.getAttribute('aria-label')!);
  });
});

describe('Calendar: trạng thái không chỉ bằng màu', () => {
  const U2 = `${T1}-u2`;
  const icon = (id: string) => document.querySelector(`[data-end="${id}"] svg`)?.innerHTML;
  const twoStatuses = () => {
    only({ [U1]: TODAY, [U2]: TODAY });
    useData.getState().update(U1, { status: 'done' });
    useData.getState().update(U2, { status: 'todo' });
  };

  it('tháng: mỗi trạng thái một hình icon', async () => {
    twoStatuses();
    open(T1);
    await waitFor(() => expect(badges()).toEqual(expect.arrayContaining([U1, U2])), { timeout: 4000 });
    expect(icon(U1)).toBeDefined();
    expect(icon(U2)).toBeDefined();
    expect(icon(U1)).not.toBe(icon(U2));
  });

  it('tuần: mỗi trạng thái một hình icon', () => {
    twoStatuses();
    open(T1);
    fireEvent.click(screen.getByRole('radio', { name: 'Tuần' }));
    expect(icon(U1)).toBeDefined();
    expect(icon(U2)).toBeDefined();
    expect(icon(U1)).not.toBe(icon(U2));
  });
});
