import { fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useMemo } from 'react';
import { MemoryRouter } from 'react-router';
import { beforeEach, describe, expect, it } from 'vitest';
import { resetStore } from '../../../test/api';
import { duration } from '../../../shared/lib/dates';
import { NO_FILTER } from '../domain/filter';
import { buildTree } from '../domain/tree';
import { useData } from '../store/data';
import { useProjectsUi } from '../store/ui';
import { ListView } from '../views/ListView';
import { DetailPanel } from './DetailPanel';

const TASK = 's1-p1-e1-t3';
const node = (id: string) => buildTree(useData.getState().items).byId[id];
const days = (id: string) => duration(node(id).start!, node(id).end!);

function Screen({ list }: { list?: boolean }) {
  const items = useData((s) => s.items);
  const tree = useMemo(() => buildTree(items), [items]);
  return list ? <ListView tree={tree} /> : <DetailPanel tree={tree} />;
}
const showPanel = (id = TASK) =>
  render(
    <MemoryRouter initialEntries={[`/projects/list?item=${id}`]}>
      <Screen />
    </MemoryRouter>,
  );
const field = (label: string) => screen.getByLabelText(label) as HTMLInputElement;

beforeEach(() => {
  resetStore();
  useProjectsUi.setState({ expanded: {}, filter: NO_FILTER });
});

describe('bảng chi tiết của mục cha', () => {
  it('sửa được cả Bắt đầu, Kết thúc, Số ngày và không còn nhãn dời cả nhánh', () => {
    showPanel();
    for (const label of ['Bắt đầu', 'Kết thúc', 'Số ngày']) expect(field(label)).toBeEnabled();
    expect(screen.queryByText(/dời cả nhánh/)).not.toBeInTheDocument();
    expect(field('Số ngày').value).toBe(String(days(TASK)));
  });

  it('đổi Số ngày chỉ áp dụng khi nhấn Enter, giữ ngày bắt đầu', async () => {
    showPanel();
    const { start } = node(TASK);
    const before = days(TASK);
    await userEvent.clear(field('Số ngày'));
    await userEvent.type(field('Số ngày'), '40');
    expect(days(TASK)).toBe(before);
    await userEvent.keyboard('{Enter}');
    expect(node(TASK).start).toBe(start);
    expect(days(TASK)).toBe(40);
    expect(screen.getByRole('status')).toHaveTextContent('Đã co giãn ngày của');
  });

  it('đổi Số ngày áp dụng khi rời ô', async () => {
    showPanel();
    await userEvent.clear(field('Số ngày'));
    await userEvent.type(field('Số ngày'), '12');
    await userEvent.tab();
    expect(days(TASK)).toBe(12);
  });

  it.each(['0', '3651', ''])('Số ngày "%s" bị bỏ, ô trở về giá trị cũ', async (value) => {
    showPanel();
    const before = days(TASK);
    await userEvent.clear(field('Số ngày'));
    if (value) await userEvent.type(field('Số ngày'), value);
    await userEvent.tab();
    expect(days(TASK)).toBe(before);
    expect(field('Số ngày').value).toBe(String(before));
  });

  it('chọn Kết thúc trong lịch thì co giãn ngay', () => {
    showPanel();
    const { start } = node(TASK);
    fireEvent.change(field('Kết thúc'), { target: { value: '2027-06-30' } });
    expect([node(TASK).start, node(TASK).end]).toEqual([start, '2027-06-30']);
  });

  it('mục cuối nhánh cũng có ô Số ngày', async () => {
    showPanel(`${TASK}-u1`);
    await userEvent.clear(field('Số ngày'));
    await userEvent.type(field('Số ngày'), '3{Enter}');
    expect(days(`${TASK}-u1`)).toBe(3);
  });
});

describe('Danh sách', () => {
  it('mục cha có ô ngày sửa được, đổi thì cấp dưới co giãn', () => {
    render(
      <MemoryRouter initialEntries={[`/projects/list?scope=${TASK}`]}>
        <Screen list />
      </MemoryRouter>,
    );
    const name = useData.getState().items[TASK].name;
    const row = screen.getByRole('button', { name }).closest('tr')!;
    const input = within(row).getByLabelText(`Kết thúc của ${name}`);
    const before = useData.getState().items;
    fireEvent.change(input, { target: { value: '2027-06-30' } });
    expect(node(TASK).end).toBe('2027-06-30');
    expect(useData.getState().items).not.toBe(before);
    expect(useData.getState().undo?.kind).toBe('dates');
  });
});
