import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useMemo } from 'react';
import { MemoryRouter } from 'react-router';
import { beforeEach, describe, expect, it } from 'vitest';
import { resetStore } from '../../../test/api';
import { NO_FILTER } from '../domain/filter';
import { createSeed } from '../domain/seed';
import { buildTree } from '../domain/tree';
import type { Status } from '../domain/types';
import { useData } from '../store/data';
import { useProjectsUi } from '../store/ui';
import { ListView } from './ListView';

const EPIC = 's1-p1-e1';
const TASK = `${EPIC}-t3`;

/** Task t3 có bốn Subtask: Done, To Do + Urgent, To Do, Hold. Mọi mục lá khác đều To Do. */
function items() {
  const seed = createSeed();
  for (const item of Object.values(seed)) {
    item.status = 'todo';
    delete item.urgent;
  }
  seed[`${TASK}-u1`].status = 'done';
  seed[`${TASK}-u2`].urgent = true;
  seed[`${TASK}-u4`].status = 'pending';
  return seed;
}

function View() {
  const data = useData((s) => s.items);
  const tree = useMemo(() => buildTree(data), [data]);
  return <ListView tree={tree} />;
}

const show = () =>
  render(
    <MemoryRouter initialEntries={[`/projects/list?scope=${EPIC}`]}>
      <View />
    </MemoryRouter>,
  );
const name = (id: string) => useData.getState().items[id].name;
const rowOf = (id: string) => screen.queryByRole('button', { name: name(id) })?.closest('tr') ?? null;
const shownRows = () => screen.getAllByRole('row').length - 1;
const legend = () => screen.getByRole('list', { name: 'Chú giải trạng thái' });
const badge = (label: string) => within(legend()).getByRole('button', { name: label });
const reset = () => screen.getAllByRole('button', { name: 'Bỏ lọc' })[0];
const click = (el: HTMLElement) => userEvent.click(el);

beforeEach(() => {
  resetStore(items());
  // Task t3 mở sẵn, các Task khác đóng.
  useProjectsUi.setState({ expanded: { [`list:${TASK}`]: true }, filter: NO_FILTER, focus: {} });
});

describe('lọc ở Danh sách', () => {
  it('bấm badge: lần 1 chỉ hiện mục khớp và cấp cha, lần 2 loại trừ, lần 3 bỏ', async () => {
    show();
    const before = shownRows();
    await click(badge('Done'));
    expect(badge('Done')).toHaveAttribute('aria-pressed', 'true');
    // Epic, Task, Subtask Done.
    expect(shownRows()).toBe(3);
    expect(rowOf(`${TASK}-u1`)).not.toBeNull();
    await click(badge('Done'));
    expect(badge('Loại trừ Done')).toHaveAttribute('data-mode', 'out');
    expect(rowOf(`${TASK}-u1`)).toBeNull();
    await click(badge('Loại trừ Done'));
    expect(badge('Done')).toHaveAttribute('aria-pressed', 'false');
    expect(shownRows()).toBe(before);
  });

  it('cấp cha không khớp được làm mờ, mục khớp thì không', async () => {
    show();
    await click(badge('Done'));
    expect(rowOf(EPIC)).toHaveClass('row-context');
    expect(rowOf(TASK)).toHaveClass('row-context');
    expect(rowOf(`${TASK}-u1`)).not.toHaveClass('row-context');
    expect(rowOf(TASK)!.innerHTML).not.toContain('italic');
  });

  it('chọn thêm trạng thái thì gộp, Urgent thì thu hẹp', async () => {
    show();
    await click(badge('Done'));
    await click(badge('Hold'));
    expect(rowOf(`${TASK}-u4`)).not.toBeNull();
    expect(rowOf(`${TASK}-u1`)).not.toBeNull();
    await click(badge('Urgent'));
    expect(screen.getByText('Không có mục nào khớp bộ lọc')).toBeInTheDocument();
  });

  it('chỉ lọc Urgent thì cha có con Urgent là cấp cha mờ', async () => {
    show();
    await click(badge('Urgent'));
    expect(shownRows()).toBe(3);
    expect(rowOf(TASK)).toHaveClass('row-context');
    expect(rowOf(`${TASK}-u2`)).not.toHaveClass('row-context');
  });

  it('nút Bỏ lọc vô hiệu khi chưa lọc, bấm thì hiện lại như cũ', async () => {
    show();
    expect(reset()).toBeDisabled();
    const before = shownRows();
    await click(badge('Done'));
    expect(reset()).toBeEnabled();
    await click(reset());
    expect(shownRows()).toBe(before);
    expect(badge('Done')).toHaveAttribute('aria-pressed', 'false');
  });

  it('không có mục khớp: báo rõ, chú giải còn, bỏ lọc được', async () => {
    show();
    await click(badge('Cancelled'));
    const notice = screen.getByText('Không có mục nào khớp bộ lọc');
    expect(legend()).toBeInTheDocument();
    await click(within(notice.closest('[data-filter-empty]') as HTMLElement).getByRole('button', { name: 'Bỏ lọc' }));
    expect(screen.queryByText('Không có mục nào khớp bộ lọc')).not.toBeInTheDocument();
  });

  it('áp và bỏ bộ lọc không đóng mở nhánh nào', async () => {
    show();
    const remembered = useProjectsUi.getState().expanded;
    const t1 = `${EPIC}-t1`;
    await click(badge('To Do'));
    // Task t1 đang đóng, có mục khớp bên trong: vẫn đóng, vẫn là mục có cấp dưới.
    expect(rowOf(`${t1}-u1`)).toBeNull();
    expect(within(rowOf(t1)!).getByRole('button', { name: 'Khoanh nhánh' })).toBeInTheDocument();
    expect(rowOf(`${TASK}-u3`)).not.toBeNull();
    await click(reset());
    expect(useProjectsUi.getState().expanded).toBe(remembered);
  });

  it('đóng nhánh lúc đang lọc thì bỏ lọc vẫn đóng', async () => {
    show();
    await click(badge('Done'));
    await click(rowOf(TASK)!.cells[1]);
    expect(rowOf(`${TASK}-u1`)).toBeNull();
    await click(reset());
    expect(rowOf(`${TASK}-u1`)).toBeNull();
  });

  it('nhóm đang làm nổi được giữ khi lọc; dòng đầu bị lọc mất rồi hiện lại', async () => {
    show();
    const t1 = `${EPIC}-t1`;
    const framed = (id: string) => rowOf(id)!.cells[0].classList.contains('border-l-primary');
    await click(within(rowOf(t1)!).getByRole('button', { name: 'Khoanh nhánh' }));
    expect(framed(t1)).toBe(true);
    await click(badge('To Do'));
    expect(framed(t1)).toBe(true);
    await click(badge('To Do'));
    await click(badge('Hold'));
    expect(rowOf(t1)).toBeNull();
    await click(reset());
    expect(framed(t1)).toBe(true);
  });

  it('Done luôn hiện bình thường; Cancelled chỉ hết mờ khi đang lọc và vẫn gạch ngang', async () => {
    useData.getState().update(`${TASK}-u3`, { status: 'cancelled' });
    show();
    const title = (id: string) => screen.getByRole('button', { name: name(id) });
    expect(title(`${TASK}-u1`).className).not.toContain('text-muted');
    expect(title(`${TASK}-u3`).className).toContain('text-muted');
    await click(badge('Done'));
    await click(badge('Cancelled'));
    expect(title(`${TASK}-u1`).className).not.toContain('text-muted');
    expect(title(`${TASK}-u3`).className).not.toContain('text-muted');
    expect(title(`${TASK}-u3`).className).toContain('line-through');
    await click(reset());
    expect(title(`${TASK}-u3`).className).toContain('text-muted');
  });

  it('đổi trạng thái làm mục không còn khớp thì ẩn ngay', async () => {
    show();
    await click(badge('Done'));
    const set = (id: string, status: Status) => useData.getState().update(id, { status });
    const leaf = name(`${TASK}-u1`);
    const { act } = await import('@testing-library/react');
    act(() => set(`${TASK}-u1`, 'todo'));
    expect(screen.queryByRole('button', { name: leaf })).not.toBeInTheDocument();
  });

  it('mục khớp không còn cấp dưới nào khớp thì không có nút khoanh', async () => {
    show();
    await click(badge('In Progress'));
    // Epic và Task t3 In Progress, không có Subtask nào In Progress.
    expect(rowOf(`${TASK}-u1`)).toBeNull();
    expect(within(rowOf(TASK)!).queryByRole('button', { name: 'Khoanh nhánh' })).not.toBeInTheDocument();
  });
});
