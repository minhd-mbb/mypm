import { render } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { beforeEach, describe, expect, it } from 'vitest';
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
  useProjectsUi.setState({ expanded: { [`gantt:${TASK}`]: true } });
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

  it('thanh mang trạng thái và Urgent bằng lớp và bằng chữ', () => {
    const urgent = `${EPIC}-t3-u2`;
    useProjectsUi.setState({ expanded: { [`gantt:${EPIC}-t3`]: true } });
    const { container } = show();
    expect(bar(container, urgent)).toHaveClass('status-todo', 'mark-urgent');
    expect(bar(container, urgent).getAttribute('aria-label')).toContain('To Do, Urgent');
    expect(bar(container, TASK)).toHaveClass('status-cancelled', 'mark-cancelled');
  });
});
