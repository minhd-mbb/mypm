import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useMemo } from 'react';
import { MemoryRouter } from 'react-router';
import { beforeEach, describe, expect, it } from 'vitest';
import { buildTree } from '../domain/tree';
import { useData } from '../store/data';
import { useProjectsUi } from '../store/ui';
import { ListView } from './ListView';
import { resetStore } from '../../../test/api';

const TASK = 's1-p1-e1-t3';
const URGENT = `${TASK}-u2`;

function View() {
  const items = useData((s) => s.items);
  const tree = useMemo(() => buildTree(items), [items]);
  return <ListView tree={tree} />;
}

/** Phạm vi là một Task, nên bảng gồm Task đó và bốn Subtask. */
const show = (scope = TASK) =>
  render(
    <MemoryRouter initialEntries={[`/projects/list?scope=${scope}`]}>
      <View />
    </MemoryRouter>,
  );
const row = (id: string) => screen.getByRole('button', { name: useData.getState().items[id].name }).closest('tr')!;

beforeEach(() => {
  resetStore();
  useProjectsUi.setState({ expanded: {}, focus: {} });
});

describe('ListView', () => {
  it('dòng Urgent có nhãn Urgent và được tô nền', () => {
    show();
    expect(within(row(URGENT)).getAllByText('Urgent').length).toBeGreaterThan(0);
    expect(row(URGENT).className).toContain('flag-urgent-tint');
  });

  it('mục cha hiện số mục con đang Urgent', () => {
    show();
    expect(within(row(TASK)).getAllByRole('img', { name: '2 mục con đang Urgent' }).length).toBeGreaterThan(0);
  });

  it('mục Urgent đã Done không còn được làm nổi, chữ vẫn như bình thường', () => {
    useData.getState().update(URGENT, { status: 'done' });
    show();
    expect(within(row(URGENT)).queryByText('Urgent')).not.toBeInTheDocument();
    expect(row(URGENT).className).not.toContain('flag-urgent-tint');
    expect(screen.getByRole('button', { name: useData.getState().items[URGENT].name }).className).not.toContain('text-muted');
  });

  it('mục Cancelled gạch ngang và tiến độ là —, không có NaN', () => {
    useData.getState().setSubtreeStatus(TASK, 'cancelled');
    const { container } = show();
    expect(screen.getByRole('button', { name: useData.getState().items[URGENT].name }).className).toContain('line-through');
    expect(within(row(TASK)).getByRole('img', { name: 'Không có mục nào để tính tiến độ' })).toHaveTextContent('—');
    expect(container.innerHTML).not.toContain('NaN');
  });
});

describe('ListView: đường kẻ phần trống', () => {
  it('có phần lấp dưới bảng, trình đọc màn hình không thấy, không thêm dòng', () => {
    const { container } = show();
    const filler = container.querySelector('[data-list-filler]');
    expect(filler).toHaveAttribute('aria-hidden', 'true');
    expect(filler?.previousElementSibling?.tagName).toBe('TABLE');
    // Một dòng tiêu đề, Task và bốn Subtask.
    expect(screen.getAllByRole('row')).toHaveLength(6);
  });
});

describe('ListView: nút chữ trạng thái', () => {
  it('bấm chữ đổi trạng thái, không mở nhánh hay mở chi tiết', async () => {
    show();
    const rows = screen.getAllByRole('row').length;
    await userEvent.click(within(row(URGENT)).getByRole('button', { name: 'Hold' }));
    expect(useData.getState().items[URGENT].status).toBe('pending');
    expect(screen.getAllByRole('row')).toHaveLength(rows);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
});

describe('ListView: cột TT, Công việc và bấm dòng', () => {
  const EPIC = 's1-p1-e1';
  const rowCount = () => screen.getAllByRole('row').length;
  const nameCell = (id: string) => row(id).cells[1];

  it('tiêu đề bắt đầu bằng TT, Công việc', () => {
    show();
    expect(screen.getAllByRole('columnheader').slice(0, 2).map((th) => th.textContent)).toEqual(['TT', 'Công việc']);
  });

  it('dòng hiện TT theo bảng', () => {
    show(EPIC);
    expect(row(EPIC).cells[0]).toHaveTextContent('1');
    expect(row(`${EPIC}-t2`).cells[0]).toHaveTextContent('1.2');
  });

  it('bấm chỗ trống của ô Công việc thì mở, bấm lần nữa thì đóng', async () => {
    show(EPIC);
    const closed = rowCount();
    await userEvent.click(nameCell(`${EPIC}-t1`));
    expect(rowCount()).toBe(closed + 4);
    await userEvent.click(nameCell(`${EPIC}-t1`));
    expect(rowCount()).toBe(closed);
  });

  it('nút mũi tên chỉ đổi một lần', async () => {
    show(EPIC);
    const closed = rowCount();
    await userEvent.click(within(row(`${EPIC}-t1`)).getByRole('button', { name: 'Mở nhánh' }));
    expect(rowCount()).toBe(closed + 4);
  });

  it('bấm tên không mở nhánh; bấm ô của mục không có con không làm gì', async () => {
    show(EPIC);
    const closed = rowCount();
    await userEvent.click(screen.getByRole('button', { name: useData.getState().items[`${EPIC}-t1`].name }));
    expect(rowCount()).toBe(closed);
    cleanup();
    show();
    const leaves = rowCount();
    await userEvent.click(nameCell(URGENT));
    expect(rowCount()).toBe(leaves);
  });
});

describe('ListView và key', () => {
  it('không hiển thị key', () => {
    const { container } = show('s1-p1-e1');
    expect(container.textContent).not.toContain('CONGVIEC-');
  });
});

describe('ListView: chú giải', () => {
  const entries = () => within(screen.getByRole('list', { name: 'Chú giải trạng thái' })).getAllByRole('listitem');

  it('mỗi tên đọc liền đúng nhãn', () => {
    show();
    expect(entries().map((li) => li.textContent)).toEqual(['To Do', 'In Progress', 'Done', 'Cancelled', 'Hold', 'Urgent']);
  });

  it('chữ chỉ thị không in đậm', () => {
    show();
    entries()
      .slice(0, 5)
      .forEach((li) => expect(li.querySelector('.underline')!.className).not.toContain('font-bold'));
  });

  it('gạch chân đúng chữ chỉ thị', () => {
    show();
    expect(entries().map((li) => li.querySelector('.underline')?.textContent ?? '')).toEqual(['T', 'P', 'D', 'C', 'H', '']);
  });
});

describe('ListView: nhánh đang chọn', () => {
  const EPIC = 's1-p1-e1';
  const T1 = `${EPIC}-t1`;
  const T2 = `${EPIC}-t2`;
  const SUB = `${T1}-u1`;
  /** Dòng hiện đủ thông tin từ cột Trạng thái. */
  const full = (id: string) => within(row(id)).queryByRole('group', { name: 'Trạng thái' }) !== null;
  const framed = (id: string) => row(id).cells[0].classList.contains('border-l-primary');
  const arrow = (id: string) => within(row(id)).getByRole('button', { name: /nhánh/ });
  const blank = (id: string) => row(id).cells[1];
  const openArrow = async (id: string) => userEvent.click(arrow(id));

  it('chưa chọn thì mọi dòng hiện đủ, không có khung', () => {
    show(EPIC);
    expect([full(EPIC), full(T1), full(T2)]).toEqual([true, true, true]);
    expect(framed(T1)).toBe(false);
  });

  it('mở bằng mũi tên: chỉ nhóm đó hiện đủ, dòng khác để trống từ cột Trạng thái', async () => {
    show(EPIC);
    await openArrow(T1);
    expect([full(T1), full(SUB), full(EPIC), full(T2)]).toEqual([true, true, false, false]);
    const outside = [...row(T2).cells].slice(2);
    expect(outside.map((c) => c.textContent)).toEqual(Array(outside.length).fill(''));
    expect(row(T2).cells[0].textContent).not.toBe('');
    expect(within(row(T2)).getByRole('button', { name: useData.getState().items[T2].name })).toBeInTheDocument();
  });

  it('khung khép bốn cạnh quanh nhóm', async () => {
    show(EPIC);
    await openArrow(T1);
    const first = [...row(T1).cells];
    const last = [...row(`${T1}-u4`).cells];
    expect(first.every((c) => c.classList.contains('border-t-primary'))).toBe(true);
    expect(last.every((c) => c.classList.contains('border-b-primary'))).toBe(true);
    expect(framed(T1) && framed(SUB)).toBe(true);
    // Cạnh phải: điện thoại ở cột Kết thúc, màn rộng ở cột Tiến độ.
    expect(first[5].className).toContain('max-md:border-r-primary');
    expect(first.at(-1)!.className).toContain('md:border-r-primary');
    expect(framed(T2)).toBe(false);
    expect([...row(SUB).cells].some((c) => c.classList.contains('border-t-primary'))).toBe(false);
  });

  it('mũi tên nhánh khác thì khung chuyển sang đó', async () => {
    show(EPIC);
    await openArrow(T1);
    await openArrow(T2);
    expect([framed(T2), framed(T1), full(T1)]).toEqual([true, false, false]);
  });

  it('mũi tên nhánh con trong khung thì khung thu về nhánh con', async () => {
    show(EPIC);
    await openArrow(EPIC); // đóng
    await openArrow(EPIC); // mở, chọn Epic
    await openArrow(T1);
    expect([framed(T1), framed(SUB), framed(EPIC), framed(T2)]).toEqual([true, true, false, false]);
  });

  it('bấm chỗ trống không chọn nhánh và không đổi khung đang có', async () => {
    show(EPIC);
    await userEvent.click(blank(T1));
    expect(full(T2)).toBe(true);
    await openArrow(T2);
    await userEvent.click(blank(`${EPIC}-t3`));
    expect([framed(T2), framed(`${EPIC}-t3`)]).toEqual([true, false]);
  });

  it.each([
    ['mũi tên', arrow],
    ['chỗ trống', blank],
  ])('đóng nhánh đang chọn bằng %s thì mọi dòng hiện đủ', async (_, target) => {
    show(EPIC);
    await openArrow(T1);
    await userEvent.click(target(T1));
    expect([full(T1), full(T2), framed(T1)]).toEqual([true, true, false]);
  });

  it('đóng cấp trên rồi mở lại bằng chỗ trống thì không tự chọn lại', async () => {
    show(EPIC);
    await openArrow(T1);
    await userEvent.click(blank(EPIC));
    await userEvent.click(blank(EPIC));
    expect([full(T1), full(T2), framed(T1)]).toEqual([true, true, false]);
  });

  it('đóng nhánh con trong khung thì khung giữ nguyên', async () => {
    show(EPIC);
    await openArrow(EPIC);
    await openArrow(EPIC);
    await userEvent.click(blank(T1));
    await userEvent.click(blank(T1));
    expect([framed(EPIC), framed(T2)]).toEqual([true, true]);
  });

  it('"Mở đến" bỏ chọn', async () => {
    show(EPIC);
    await openArrow(T1);
    await userEvent.click(screen.getByRole('button', { name: 'Subtask' }));
    expect([full(EPIC), full(T2), framed(T1)]).toEqual([true, true, false]);
  });
});
