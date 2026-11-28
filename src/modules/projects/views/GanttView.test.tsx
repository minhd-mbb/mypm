import { render } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { beforeEach, describe, expect, it } from 'vitest';
import { NO_FILTER } from '../domain/filter';
import { useData } from '../store/data';
import { useProjectsUi } from '../store/ui';
import { GanttView } from './GanttView';
import { resetStore } from '../../../test/api';

const EPIC = 's1-p1-e1';
const TASK = `${EPIC}-t5`;
const LEAF = `${TASK}-u1`;

const show = (scope = EPIC) =>
  render(
    <MemoryRouter initialEntries={[`/projects/gantt?scope=${scope}`]}>
      <GanttView />
    </MemoryRouter>,
  );
const bars = (container: HTMLElement) => [...container.querySelectorAll<HTMLElement>('[data-bar]')];
const bar = (container: HTMLElement, id: string) => container.querySelector<HTMLElement>(`[data-bar="${id}"]`)!;

beforeEach(() => {
  resetStore();
  useProjectsUi.setState({ expanded: { [`gantt:${TASK}`]: true }, filter: NO_FILTER });
});

describe('GanttView', () => {
  it('mục Cancelled sớm hơn ngày của cha vẫn nằm trong khung thời gian', () => {
    // Một subtask còn mở để ngày của Task không tính mục Cancelled.
    useData.getState().update(`${TASK}-u2`, { status: 'todo' });
    useData.getState().setDates(LEAF, '2026-01-05', '2026-01-09');
    const { container } = show();
    expect(bars(container).length).toBeGreaterThan(1);
    for (const el of bars(container)) expect(parseFloat(el.style.left)).toBeGreaterThanOrEqual(0);
  });

  it('phạm vi toàn Cancelled không có NaN', () => {
    useData.getState().setSubtreeStatus(EPIC, 'cancelled');
    const { container } = show();
    expect(bars(container).length).toBeGreaterThan(1);
    expect(container.innerHTML).not.toContain('NaN');
  });

  it('đang lọc: chỉ còn mục khớp, cấp cha mang lớp mờ', () => {
    useProjectsUi.setState({ filter: { statuses: [], urgent: true }, expanded: { [`gantt:${EPIC}-t3`]: true } });
    const { container } = show();
    const ids = bars(container).map((el) => el.dataset.bar!);
    const { items } = useData.getState();
    expect(ids).toContain(`${EPIC}-t3-u2`);
    for (const id of ids) {
      const context = bar(container, id).classList.contains('mark-context');
      expect(context).toBe(!items[id].urgent);
    }
  });

  it('đang lọc: thanh của mục khớp đã Done không bị làm nhạt', () => {
    useData.getState().update(LEAF, { status: 'done' });
    useProjectsUi.setState({ filter: { statuses: ['done'], urgent: false } });
    const { container } = show();
    expect(bar(container, LEAF)).not.toHaveClass('mark-closed');
  });

  it('đang lọc mà không có mục khớp thì báo rõ', () => {
    useData.getState().setSubtreeStatus(EPIC, 'cancelled');
    useProjectsUi.setState({ filter: { statuses: ['done'], urgent: false } });
    const { container, getByText } = show();
    expect(getByText('Không có mục nào khớp bộ lọc')).toBeInTheDocument();
    expect(bars(container)).toHaveLength(0);
  });

  it('thanh mang trạng thái và Urgent bằng lớp và bằng chữ', () => {
    const urgent = `${EPIC}-t3-u2`;
    useProjectsUi.setState({ expanded: { [`gantt:${EPIC}-t3`]: true } });
    const { container } = show();
    expect(bar(container, urgent)).toHaveClass('status-todo', 'mark-urgent');
    expect(bar(container, urgent).getAttribute('aria-label')).toContain('To Do, Urgent');
    expect(bar(container, TASK)).toHaveClass('status-cancelled', 'mark-cancelled');
  });
});
