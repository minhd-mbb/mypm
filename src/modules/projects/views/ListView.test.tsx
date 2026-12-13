import { act, cleanup, render, screen, within } from '@testing-library/react';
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
  const nameCell = (id: string) => row(id).cells[2];

  it('tiêu đề bắt đầu bằng TT, Công việc', () => {
    show();
    expect(screen.getAllByRole('columnheader').slice(0, 3).map((th) => th.textContent)).toEqual(['TT', '', 'Công việc']);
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

  it('dùng chung kiểu badge của Gantt: có icon, không gạch chân chữ', () => {
    show();
    for (const li of entries()) {
      expect(li.querySelector('svg')).not.toBeNull();
      expect(li.querySelector('.underline')).toBeNull();
    }
  });
});

describe('ListView: khoanh nhánh', () => {
  const EPIC = 's1-p1-e1';
  const T1 = `${EPIC}-t1`;
  const T2 = `${EPIC}-t2`;
  const SUB = `${T1}-u1`;
  const rowCount = () => screen.getAllByRole('row').length;
  const name = (id: string) => useData.getState().items[id].name;
  /** Dòng hiện đủ thông tin từ cột Trạng thái. */
  const full = (id: string) => within(row(id)).queryByRole('group', { name: 'Trạng thái' }) !== null;
  const framed = (id: string) => row(id).cells[0].classList.contains('border-l-primary');
  const button = (id: string) => within(row(id)).getByRole('button', { name: 'Khoanh nhánh' });
  const blank = (id: string) => row(id).cells[2];
  const frame = async (id: string) => userEvent.click(button(id));

  it('mục có cấp dưới có nút khoanh và nút mở, đóng; mục không có con thì không', () => {
    show(EPIC);
    expect(button(T1)).toHaveAttribute('aria-pressed', 'false');
    expect(within(row(T1)).getByRole('button', { name: /^(Mở|Đóng) nhánh / })).toBeInTheDocument();
    cleanup();
    show();
    expect(within(row(URGENT)).queryByRole('button', { name: 'Khoanh nhánh' })).not.toBeInTheDocument();
  });

  it('chưa khoanh thì mọi dòng hiện đủ, không có khung', () => {
    show(EPIC);
    expect([full(EPIC), full(T1), full(T2)]).toEqual([true, true, true]);
    expect(framed(T1)).toBe(false);
  });

  it('bấm nút không mở, đóng nhánh; nhánh đóng thì khung một dòng, dòng khác để trống từ cột Trạng thái', async () => {
    show(EPIC);
    const closed = rowCount();
    await frame(T1);
    expect(rowCount()).toBe(closed);
    expect(button(T1)).toHaveAttribute('aria-pressed', 'true');
    expect([full(T1), full(EPIC), full(T2)]).toEqual([true, false, false]);
    const cells = [...row(T1).cells];
    expect(cells.every((c) => c.classList.contains('border-t-primary'))).toBe(true);
    expect(cells.every((c) => c.classList.contains('border-b-primary'))).toBe(true);
    const outside = [...row(T2).cells].slice(3);
    expect(outside.map((c) => c.textContent)).toEqual(Array(outside.length).fill(''));
    expect(row(T2).cells[0].textContent).not.toBe('');
    expect(within(row(T2)).getByRole('button', { name: name(T2) })).toBeInTheDocument();
  });

  it('khung khép bốn cạnh quanh nhóm đang mở', async () => {
    show(EPIC);
    await userEvent.click(blank(T1));
    await frame(T1);
    const first = [...row(T1).cells];
    const last = [...row(`${T1}-u4`).cells];
    expect(first.every((c) => c.classList.contains('border-t-primary'))).toBe(true);
    expect(last.every((c) => c.classList.contains('border-b-primary'))).toBe(true);
    expect(framed(T1) && framed(SUB)).toBe(true);
    // Cạnh phải: điện thoại ở cột Kết thúc, màn rộng ở cột Tiến độ.
    expect(first[7].className).toContain('max-md:border-r-primary');
    expect(first.at(-1)!.className).toContain('md:border-r-primary');
    expect(framed(T2)).toBe(false);
    expect([...row(SUB).cells].some((c) => c.classList.contains('border-t-primary'))).toBe(false);
  });

  it('bấm lại nút thì trở về bình thường', async () => {
    show(EPIC);
    await frame(T1);
    await frame(T1);
    expect([full(T1), full(T2), framed(T1)]).toEqual([true, true, false]);
    expect(button(T1)).toHaveAttribute('aria-pressed', 'false');
  });

  it('nút của mục ngoài khung thì khung chuyển sang đó', async () => {
    show(EPIC);
    await frame(T1);
    await frame(T2);
    expect([framed(T2), framed(T1), full(T1)]).toEqual([true, false, false]);
  });

  it('nút của mục con trong khung thì khung thu về mục con', async () => {
    show(EPIC);
    await frame(EPIC);
    await frame(T1);
    expect([framed(T1), framed(EPIC), framed(T2)]).toEqual([true, false, false]);
  });

  it('bấm trong khung giữ khung: mở, đóng chính nó và nhánh con, đổi trạng thái', async () => {
    show(EPIC);
    await frame(EPIC);
    await userEvent.click(blank(T1));
    await userEvent.click(within(row(SUB)).getByRole('button', { name: 'Hold' }));
    await userEvent.click(blank(T1));
    expect([framed(EPIC), framed(T2)]).toEqual([true, true]);
    await userEvent.click(blank(EPIC));
    expect(framed(EPIC)).toBe(true);
    expect(rowCount()).toBe(2);
  });

  it.each([
    ['tên', (id: string) => screen.getByRole('button', { name: name(id) })],
    ['cột TT', (id: string) => row(id).cells[0]],
    ['cột để trống', (id: string) => row(id).cells[3]],
    ['nút thêm', (id: string) => within(row(id)).getByRole('button', { name: /^Thêm / })],
  ])('bấm %s ở dòng ngoài khung thì bỏ khung', async (_, target) => {
    show(EPIC);
    await frame(T1);
    await userEvent.click(target(T2));
    expect([full(T1), full(T2), framed(T1)]).toEqual([true, true, false]);
  });

  it('bấm chỗ trống ngoài khung thì bỏ khung và vẫn mở nhánh đó', async () => {
    show(EPIC);
    const closed = rowCount();
    await frame(T1);
    await userEvent.click(blank(T2));
    expect(framed(T1)).toBe(false);
    expect(rowCount()).toBeGreaterThan(closed);
  });

  it('đóng cấp trên (ngoài khung) thì không tự khoanh lại khi mở ra', async () => {
    show(EPIC);
    await userEvent.click(blank(T1));
    await frame(T1);
    await userEvent.click(blank(EPIC));
    await userEvent.click(blank(EPIC));
    expect([full(T1), full(T2), framed(T1)]).toEqual([true, true, false]);
  });

  it('bấm ngoài các dòng thì giữ khung', async () => {
    show(EPIC);
    await frame(T1);
    await userEvent.click(screen.getByRole('columnheader', { name: 'Công việc' }));
    expect(framed(T1)).toBe(true);
  });

  it('mục đang khoanh mất hết cấp dưới thì không còn khung', async () => {
    show(EPIC);
    await frame(T1);
    act(() => [1, 2, 3, 4].forEach((n) => useData.getState().remove(`${T1}-u${n}`)));
    expect([full(T1), full(T2), framed(T1)]).toEqual([true, true, false]);
  });

  it('khung đã nhớ từ trước, nhánh đang đóng: khoanh một dòng và bỏ được', async () => {
    useProjectsUi.setState({ focus: { [EPIC]: T1 } });
    show(EPIC);
    expect([framed(T1), full(T2)]).toEqual([true, false]);
    await frame(T1);
    expect([framed(T1), full(T2)]).toEqual([false, true]);
  });

  it('"Mở đến" bỏ khung', async () => {
    show(EPIC);
    await frame(T1);
    await userEvent.click(screen.getByRole('button', { name: 'Subtask' }));
    expect([full(EPIC), full(T2), framed(T1)]).toEqual([true, true, false]);
  });
});

describe('ListView: cột khoanh và đường kẻ cây', () => {
  const EPIC = 's1-p1-e1';

  it('nút khoanh ở cột riêng ngay sau TT; dấu +/− mở đóng nhánh ở ô tên', async () => {
    show(EPIC);
    const cells = row(EPIC).cells;
    expect(within(cells[1]).getByRole('button', { name: 'Khoanh nhánh' })).toBeInTheDocument();
    const before = screen.getAllByRole('row').length;
    const toggle = within(cells[2]).getByRole('button', { name: /^(Mở|Đóng) nhánh / });
    await userEvent.click(toggle);
    expect(screen.getAllByRole('row').length).not.toBe(before);
    // Mở lại để thấy đường nối ở dòng con.
    if (screen.getAllByRole('row').length < before) await userEvent.click(toggle);
    expect(row(`${EPIC}-t1`).cells[2].querySelector('[data-line="up"]')).not.toBeNull();
  });
});
