import { fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useMemo } from 'react';
import { MemoryRouter } from 'react-router';
import { beforeEach, describe, expect, it } from 'vitest';
import { resetStore } from '../../../test/api';
import { DetailPanel } from '../components/DetailPanel';
import { buildTree, progressPercent } from '../domain/tree';
import { useData } from '../store/data';
import { useProjectsUi } from '../store/ui';
import { ListView } from './ListView';

const TASK = 's1-p1-e1-t3';
const LEAF = `${TASK}-u1`;

function Screen({ panel }: { panel: boolean }) {
  const items = useData((s) => s.items);
  const tree = useMemo(() => buildTree(items), [items]);
  return panel ? <DetailPanel tree={tree} /> : <ListView tree={tree} />;
}

const open = (query: string, panel = false) =>
  render(
    <MemoryRouter initialEntries={[`/projects/list?${query}`]}>
      <Screen panel={panel} />
    </MemoryRouter>,
  );
const list = () => open(`scope=${TASK}`);
const item = (id: string) => useData.getState().items[id];
const row = (id: string) => screen.getByRole('button', { name: item(id).name }).closest('tr')!;
const field = (id: string) => screen.getByRole('button', { name: `% hoàn thành của ${item(id).name}` });
const bar = (id: string) => screen.getByRole('progressbar', { name: `Tiến độ của ${item(id).name}` });
const percent = (id: string) => progressPercent(buildTree(useData.getState().items).byId[id]);

beforeEach(() => {
  resetStore();
  useProjectsUi.setState({ expanded: {}, focus: {} });
  [1, 2, 3, 4].forEach((u) => useData.getState().update(`${TASK}-u${u}`, { status: 'todo' }));
});

describe('Danh sách: cột %', () => {
  it('đứng ngay trước cột Tiến độ', () => {
    list();
    const heads = screen.getAllByRole('columnheader').map((th) => th.textContent);
    expect(heads.indexOf('%')).toBe(heads.indexOf('Tiến độ') - 1);
  });

  const choose = async (id: string, stop: number) => {
    await userEvent.click(field(id));
    await userEvent.click(screen.getByRole('button', { name: `${stop}%` }));
  };

  it('chọn ở mục lá: trạng thái, thanh tiến độ và mục cha đổi theo', async () => {
    list();
    await choose(LEAF, 100);
    expect(item(LEAF).status).toBe('done');
    expect(bar(LEAF)).toHaveAttribute('aria-valuenow', '100');
    expect(bar(TASK)).toHaveAttribute('aria-valuenow', String(percent(TASK)));
    expect(percent(TASK)).toBeGreaterThan(0);
    expect(within(row(TASK)).getByText(`${percent(TASK)}%`)).toBeInTheDocument();
  });

  it('chọn 10–90 thì thành In Progress', async () => {
    list();
    await choose(LEAF, 40);
    expect(item(LEAF)).toMatchObject({ status: 'in_progress', progress: 40 });
    expect(field(LEAF)).toHaveTextContent('40%');
  });

  it('không còn ô gõ % trong Danh sách', () => {
    list();
    expect(screen.queryByRole('spinbutton', { name: /% hoàn thành/ })).not.toBeInTheDocument();
  });

  it('mục cha không chỉnh được', () => {
    list();
    expect(within(row(TASK)).queryByRole('button', { name: /% hoàn thành/ })).not.toBeInTheDocument();
    expect(within(row(TASK)).getByText('0%')).toBeInTheDocument();
  });

  it('mục lá Cancelled hiện số đã lưu, không sửa được', () => {
    useData.getState().setProgress(LEAF, 40);
    useData.getState().update(LEAF, { status: 'cancelled' });
    list();
    expect(within(row(LEAF)).queryByRole('button', { name: /% hoàn thành/ })).not.toBeInTheDocument();
    expect(within(row(LEAF)).getByText('40%')).toBeInTheDocument();
    expect(bar(LEAF)).toHaveAttribute('aria-valuenow', '40');
  });

  it('ô ngày dùng kiểu gọn', () => {
    list();
    expect(within(row(LEAF)).getByLabelText(`Bắt đầu của ${item(LEAF).name}`)).toHaveClass('field-quiet');
    expect(within(row(LEAF)).getByLabelText(`Kết thúc của ${item(LEAF).name}`)).toHaveClass('field-quiet');
  });
});

describe('bảng chi tiết: ô % hoàn thành', () => {
  const box = () => screen.getByLabelText<HTMLInputElement>('% hoàn thành');

  it('nhập được ở mục lá', async () => {
    open(`item=${LEAF}`, true);
    await userEvent.clear(box());
    await userEvent.type(box(), '25{Enter}');
    expect(item(LEAF)).toMatchObject({ status: 'in_progress', progress: 25 });
  });

  it.each(['', '101', '12.5', '-1'])('"%s" bị bỏ, giữ giá trị cũ', async (value) => {
    useData.getState().setProgress(LEAF, 40);
    open(`item=${LEAF}`, true);
    await userEvent.clear(box());
    if (value) await userEvent.type(box(), value);
    await userEvent.tab();
    expect(box().value).toBe('40');
    expect(item(LEAF)).toMatchObject({ status: 'in_progress', progress: 40 });
  });

  it('Esc bỏ chữ đang gõ', async () => {
    useData.getState().setProgress(LEAF, 40);
    open(`item=${LEAF}`, true);
    await userEvent.clear(box());
    await userEvent.type(box(), '7{Escape}');
    expect(item(LEAF).progress).toBe(40);
  });

  it('lăn chuột trên ô đang focus thì ô mất focus, giá trị không đổi', () => {
    useData.getState().setProgress(LEAF, 40);
    open(`item=${LEAF}`, true);
    box().focus();
    fireEvent.wheel(box(), { deltaY: 100 });
    expect(box()).not.toHaveFocus();
    expect(item(LEAF).progress).toBe(40);
  });

  it('mục cha chỉ đọc', () => {
    useData.getState().setProgress(LEAF, 100);
    open(`item=${TASK}`, true);
    expect(box()).toBeDisabled();
    expect(box().value).toBe(String(percent(TASK)));
  });

  it('mục lá Cancelled chỉ đọc', () => {
    useData.getState().update(LEAF, { status: 'cancelled' });
    open(`item=${LEAF}`, true);
    expect(box()).toBeDisabled();
  });

  it('mục cha không còn gì để tính thì hiện —', () => {
    useData.getState().setSubtreeStatus(TASK, 'cancelled');
    open(`item=${TASK}`, true);
    expect(box().value).toBe('—');
  });

  it('ô trong bảng chi tiết vẫn có viền', () => {
    open(`item=${LEAF}`, true);
    expect(box()).not.toHaveClass('field-quiet');
  });
});
