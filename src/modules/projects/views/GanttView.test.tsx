import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { beforeEach, describe, expect, it } from 'vitest';
import { NO_FILTER } from '../domain/filter';
import { buildTree, progressPercent } from '../domain/tree';
import { useData } from '../store/data';
import { useProjectsUi } from '../store/ui';
import { GanttView } from './GanttView';
import { NAME_DEFAULT, NAME_MAX, NAME_MIN, useGanttNameWidth } from './ganttWidth';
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
    expect(bar(container, TASK)).toHaveClass('status-cancelled', 'mark-closed');
  });
});

describe('Gantt: độ rộng cột tên', () => {
  const KEY = 'mypm-gantt-name-width';
  const handle = () => screen.getByRole('separator', { name: 'Độ rộng cột tên' });
  const width = () => useGanttNameWidth.getState().width;
  const column = (container: HTMLElement) =>
    container.querySelector<HTMLElement>('[style*="--name-w"]')!.style.getPropertyValue('--name-w');

  beforeEach(() => useGanttNameWidth.setState({ width: NAME_DEFAULT }));

  it('mặc định 320px, giới hạn 160 đến 560', () => {
    const { container } = show();
    expect(column(container)).toBe('320px');
    expect(handle()).toHaveAttribute('aria-valuenow', '320');
    expect([NAME_MIN, NAME_MAX]).toEqual([160, 560]);
    expect([handle().getAttribute('aria-valuemin'), handle().getAttribute('aria-valuemax')]).toEqual(['160', '560']);
  });

  it('kéo chuột đổi độ rộng, thả rồi thì thôi', () => {
    const { container } = show();
    fireEvent.pointerDown(handle(), { button: 0, clientX: 320 });
    fireEvent.pointerMove(handle(), { clientX: 420 });
    expect(column(container)).toBe('420px');
    fireEvent.pointerMove(handle(), { clientX: 2000 });
    expect(width()).toBe(560);
    fireEvent.pointerUp(handle());
    fireEvent.pointerMove(handle(), { clientX: 100 });
    expect(width()).toBe(560);
  });

  it.each([
    ['ArrowLeft', 304],
    ['ArrowRight', 336],
    ['Home', 160],
    ['End', 560],
  ])('phím %s cho %i', (key, expected) => {
    show();
    fireEvent.keyDown(handle(), { key });
    expect(width()).toBe(expected);
  });

  it('độ rộng cố định, không đo lại theo nội dung của node đang chọn', () => {
    useGanttNameWidth.setState({ width: 400 });
    const { container } = show();
    expect(column(container)).toBe('400px');
  });

  it('bấm đúp về mặc định', () => {
    show();
    fireEvent.keyDown(handle(), { key: 'End' });
    fireEvent.doubleClick(handle());
    expect(width()).toBe(NAME_DEFAULT);
  });

  it.each([
    ['"rộng"', 320],
    ['null', 320],
    ['40', 160],
    ['9000', 560],
    ['400', 400],
  ])('giá trị đã lưu %s đọc thành %i', async (saved, expected) => {
    window.localStorage.setItem(KEY, `{"state":{"width":${saved}},"version":0}`);
    await useGanttNameWidth.persist.rehydrate();
    expect(width()).toBe(expected);
  });
});

describe('Gantt: thanh công việc', () => {
  const fill = (container: HTMLElement, id: string) => bar(container, id).querySelector<HTMLElement>('[data-progress]');

  it.each([
    ['mục cuối nhánh', LEAF],
    ['mục cha', TASK],
  ])('%s được tô từ trái theo đúng %%', (_, id) => {
    useData.getState().update(`${TASK}-u2`, { status: 'todo' });
    useData.getState().update(LEAF, { status: 'todo' });
    useData.getState().setProgress(LEAF, 40);
    const percent = progressPercent(buildTree(useData.getState().items).byId[id])!;
    const { container } = show();
    expect(percent).toBeGreaterThan(0);
    expect(fill(container, id)!.style.width).toBe(`${percent}%`);
    expect(fill(container, id)).toHaveClass('gantt-fill', 'inset-y-0', 'left-0');
    expect(bar(container, id).getAttribute('aria-label')).toContain(`${percent}% hoàn thành`);
  });

  it('không tính được %% thì không tô', () => {
    useData.getState().setSubtreeStatus(TASK, 'cancelled');
    const { container } = show();
    expect(fill(container, TASK)).toBeNull();
    expect(bar(container, TASK).getAttribute('aria-label')).not.toContain('hoàn thành');
  });

  it('thanh không có viền', () => {
    const { container } = show();
    for (const el of bars(container)) {
      expect([...el.classList].filter((c) => c === 'border' || c.startsWith('border-'))).toEqual([]);
    }
  });
});

describe('GanttView: đường kẻ cây', () => {
  it('nút khoanh đứng trước đường kẻ; dấu +/− mở đóng nhánh', () => {
    const { container } = render(
      <MemoryRouter initialEntries={['/projects/gantt?scope=s1-p1-e1']}>
        <GanttView />
      </MemoryRouter>,
    );
    const cells = () => container.querySelectorAll('[data-name-cell]');
    const root = cells()[0];
    const toggle = root.querySelector('[aria-expanded][aria-label^="Đóng nhánh"]')!;
    const frame = root.querySelector('[aria-label="Khoanh nhánh"]')!;
    expect(frame.compareDocumentPosition(toggle) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(cells()[1].querySelector('[data-line="up"]')).not.toBeNull();
    fireEvent.click(toggle);
    expect(cells()).toHaveLength(1);
  });
});

describe('GanttView: mũi tên dependency', () => {
  it('vẽ khi cả hai dòng đang hiện', () => {
    useData.getState().setSubtreeStatus(`${EPIC}-t1`, 'todo');
    useData.getState().setSubtreeStatus(`${EPIC}-t2`, 'todo');
    useData.getState().link(`${EPIC}-t1`, `${EPIC}-t2`);
    const { container } = show();
    expect(container.querySelector(`[data-link="${EPIC}-t1>${EPIC}-t2"]`)).not.toBeNull();
  });
});
