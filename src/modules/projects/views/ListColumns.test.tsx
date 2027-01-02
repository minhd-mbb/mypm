import { fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useMemo } from 'react';
import { MemoryRouter } from 'react-router';
import { beforeEach, describe, expect, it } from 'vitest';
import { resetStore } from '../../../test/api';
import { duration } from '../../../shared/lib/dates';
import { buildTree } from '../domain/tree';
import { STATUS_LABEL, type Status } from '../domain/types';
import { useData } from '../store/data';
import { useProjectsUi } from '../store/ui';
import { ListView } from './ListView';

const TASK = 's1-p1-e1-t3';
const LEAF = `${TASK}-u1`;

function View() {
  const items = useData((s) => s.items);
  const tree = useMemo(() => buildTree(items), [items]);
  return <ListView tree={tree} />;
}

/** Phạm vi là một Task, nên bảng gồm Task đó và bốn Subtask. */
const show = () =>
  render(
    <MemoryRouter initialEntries={[`/projects/list?scope=${TASK}`]}>
      <View />
    </MemoryRouter>,
  );
const node = (id: string) => buildTree(useData.getState().items).byId[id];
const name = (id: string) => screen.getByRole('button', { name: node(id).name });
const row = (id: string) => name(id).closest('tr')!;
const heads = () => screen.getAllByRole('columnheader');
const cell = (id: string, head: string) =>
  within(row(id)).getAllByRole('cell')[heads().findIndex((th) => th.textContent === head)];
const days = (id: string) =>
  screen.getByRole<HTMLInputElement>('spinbutton', { name: `Số ngày của ${node(id).name}` });
const length = (id: string) => duration(node(id).start!, node(id).end!);

beforeEach(() => {
  resetStore();
  useProjectsUi.setState({ expanded: {}, focus: {} });
  [1, 2, 3, 4].forEach((u) => useData.getState().update(`${TASK}-u${u}`, { status: 'todo' }));
});

describe('Danh sách: cột', () => {
  it('đúng thứ tự, tiêu đề viết hoa và căn giữa', () => {
    show();
    expect(heads().map((th) => th.textContent)).toEqual([
      'TT',
      '',
      'Công việc',
      'Trạng thái',
      'Chuyển',
      'Check-In',
      'Bắt đầu',
      'Kết thúc',
      'Số ngày',
      '%',
      'Tiến độ',
    ]);
    heads().forEach((th) => {
      expect(th.closest('tr')!.className).toContain('uppercase');
      expect(th.closest('tr')!.className).toContain('text-center');
    });
  });

  it('cột ngày hẹp vừa đủ dd/MM/yyyy, bảng co được tới 600px khi khung chi tiết ghim bên cạnh', () => {
    const { container } = show();
    const head = (text: string) => heads().find((th) => th.textContent === text)!;
    for (const text of ['Bắt đầu', 'Kết thúc']) expect(head(text).className).toContain('md:w-27');
    expect(head('Check-In').className).toContain('w-15');
    expect(head('Tiến độ').className).toContain('w-14');
    const area = container.querySelector('[data-reorder-area]')!;
    expect(area.className).toContain('md:min-w-[600px]');
    expect(area.className).toContain('pointer-coarse:md:min-w-[712px]');
  });

  // Vùng bảng: từ 940px đủ cột; 820–939px bỏ Tiến độ, Số ngày; hẹp hơn bỏ thêm %, Check-In, Bắt đầu.
  it('ẩn dần cột phụ theo bề rộng vùng bảng; cột Chuyển không bao giờ ẩn', () => {
    const { container } = show();
    expect(container.querySelector('[data-reorder-area]')!.parentElement).toHaveClass('@container');
    const head = (text: string) => heads().find((th) => th.textContent === text)!;
    const hidden = (text: string, rule: string) => {
      expect(head(text)).toHaveClass(rule);
      expect(cell(LEAF, text)).toHaveClass(rule);
    };
    for (const text of ['Tiến độ', 'Số ngày']) hidden(text, 'md:@max-[939px]:hidden');
    for (const text of ['%', 'Check-In', 'Bắt đầu']) hidden(text, 'md:@max-[819px]:hidden');
    for (const text of ['TT', 'Công việc', 'Trạng thái', 'Chuyển', 'Kết thúc']) {
      expect(head(text).className).not.toContain('@max-');
    }
  });

  it('dòng của mục đang xem được đánh dấu', () => {
    render(
      <MemoryRouter initialEntries={[`/projects/list?scope=${TASK}&item=${LEAF}`]}>
        <View />
      </MemoryRouter>,
    );
    expect(row(LEAF)).toHaveAttribute('aria-current', 'true');
    // Nền rất nhạt để chữ phụ và nút trạng thái vẫn đạt 4,5:1, thêm vạch primary ở mép trái.
    expect(row(LEAF)).toHaveClass('[&>td]:bg-selected/25!', '[&>td:first-child]:shadow-[inset_3px_0_0_0_var(--color-primary)]');
    expect(row(TASK)).not.toHaveAttribute('aria-current');
  });

  // Ở 1280px bảng rộng khoảng 944px: các cột phụ cố định phải chừa cho tên ít nhất 220px.
  it('cột phụ chừa đủ chỗ cho cột Công việc', () => {
    show();
    const fixed = heads()
      .map((th) => /(?:^| )md:w-(\d+)/.exec(th.className)?.[1] ?? /(?:^| )w-(\d+)/.exec(th.className)?.[1])
      .filter(Boolean)
      .map((n) => Number(n) * 4);
    expect(fixed).toHaveLength(10);
    expect(944 - fixed.reduce((a, b) => a + b, 0)).toBeGreaterThanOrEqual(220);
  });

  it('nhãn cấp chỉ ẩn khi bảng hẹp hơn 1000px (quy tắc đang có hiệu lực vì bảng có thể hẹp tới 940px)', () => {
    show();
    const badge = within(row(LEAF)).getAllByText(/^Subtask$/i)[0].closest('span.hidden');
    expect(badge?.className).toContain('md:@max-[999px]:hidden');
  });

  it('tiêu đề chữ nhỏ 11px và không xuống dòng', () => {
    show();
    expect(heads()[0].closest('thead')).toHaveClass('text-[11px]');
    expect(heads()[0].closest('tr')).toHaveClass('whitespace-nowrap');
  });

  it('giá trị ở cột Trạng thái chữ nhỏ 11px', () => {
    show();
    expect(cell(LEAF, 'Trạng thái')).toHaveClass('text-[11px]');
  });

  it('cột Chuyển giữ các chữ chỉ thị', () => {
    show();
    const letters = within(cell(LEAF, 'Chuyển')).getByRole('group', { name: 'Trạng thái' });
    expect(within(letters).getAllByRole('button')).toHaveLength(5);
    // Cột Trạng thái vẫn đọc được bên cạnh cột Chuyển.
    expect(cell(LEAF, 'Trạng thái').textContent).not.toBe('');
  });

  it.each<[Status, boolean]>([
    ['todo', false],
    ['in_progress', true],
    ['pending', true],
    ['done', false],
    ['cancelled', false],
  ])('cột Trạng thái hiện %s, đậm: %s', (status, bold) => {
    useData.getState().setUrgent(LEAF, false);
    useData.getState().update(LEAF, { status });
    show();
    const status_ = cell(LEAF, 'Trạng thái');
    expect(status_).toHaveTextContent(STATUS_LABEL[status]);
    expect(status_).toHaveClass('text-center');
    expect(status_).not.toHaveClass('uppercase');
    // Chip bo 6px; độ đậm theo quy tắc của cột.
    expect(status_.firstElementChild).toHaveClass('rounded-md', bold ? 'font-bold' : 'font-normal');
  });

  it('mục đang Gấp thì đậm dù To Do', () => {
    useData.getState().setUrgent(LEAF, true);
    show();
    expect(cell(LEAF, 'Trạng thái')).toHaveClass('font-bold');
  });

  it('mục có con không đậm dù In Progress', () => {
    useData.getState().update(LEAF, { status: 'in_progress' });
    show();
    expect(cell(TASK, 'Trạng thái')).toHaveTextContent('In Progress');
    expect(cell(TASK, 'Trạng thái')).toHaveClass('font-normal');
  });

  it('mục có con không đậm dù đang Gấp, kể cả khi đóng nhánh', () => {
    useData.getState().setUrgent(TASK, true);
    useProjectsUi.setState({ expanded: { [`list:${TASK}`]: false } });
    show();
    expect(cell(TASK, 'Trạng thái')).toHaveClass('font-normal');
  });

  it('đổi trạng thái bằng chữ thì cột Trạng thái đổi theo', async () => {
    show();
    await userEvent.click(within(row(LEAF)).getByRole('button', { name: 'Hold' }));
    expect(cell(LEAF, 'Trạng thái')).toHaveTextContent('Hold');
  });
});

describe('Danh sách: tên', () => {
  it.each<[Status, boolean]>([
    ['done', true],
    ['cancelled', true],
    ['in_progress', false],
    ['todo', false],
  ])('trạng thái %s gạch giữa: %s', (status, struck) => {
    useData.getState().update(LEAF, { status });
    show();
    expect(name(LEAF).classList.contains('line-through')).toBe(struck);
    // Gạch chân khi trỏ sẽ làm mất gạch giữa.
    expect(name(LEAF).classList.contains('hover:underline')).toBe(!struck);
  });

  it('Done giữ màu thường, Cancelled chữ mờ', () => {
    useData.getState().update(LEAF, { status: 'done' });
    useData.getState().update(`${TASK}-u2`, { status: 'cancelled' });
    show();
    expect(name(LEAF)).not.toHaveClass('text-muted');
    expect(name(`${TASK}-u2`)).toHaveClass('text-muted');
  });

  it('màn rộng: tên dài xuống dòng; điện thoại cắt bớt vì cột quá hẹp', () => {
    show();
    expect(name(LEAF)).not.toHaveClass('truncate');
    expect(name(LEAF)).toHaveClass('max-md:truncate', 'md:wrap-break-word');
  });
});

describe('Danh sách: căn giữa', () => {
  it.each(['Chuyển', 'Bắt đầu', 'Kết thúc', 'Số ngày'])('cột %s căn giữa', (head) => {
    show();
    expect(cell(LEAF, head)).toHaveClass('text-center');
    expect(cell(LEAF, head)).not.toHaveClass('text-right');
  });

  it('nội dung trong ô cũng căn giữa', () => {
    show();
    expect(within(cell(LEAF, 'Chuyển')).getByRole('group')).toHaveClass('justify-center');
    expect(cell(LEAF, 'Bắt đầu').querySelector('input')).toHaveClass('date-center');
    expect(days(LEAF)).toHaveClass('text-center');
  });
});

describe('Danh sách: Số ngày', () => {
  it('bấm vào ô thì hiện thanh trượt, thả chuột là đổi số ngày', async () => {
    show();
    await userEvent.click(days(LEAF));
    const slider = screen.getByRole('slider', { name: `Số ngày của ${node(LEAF).name}` });
    fireEvent.change(slider, { target: { value: '14' } });
    fireEvent.pointerUp(slider);
    expect(length(LEAF)).toBe(14);
  });

  it('mục lá: đổi số ngày, giữ ngày bắt đầu', async () => {
    show();
    const { start } = node(LEAF);
    await userEvent.clear(days(LEAF));
    await userEvent.type(days(LEAF), '9{Enter}');
    expect(node(LEAF).start).toBe(start);
    expect(length(LEAF)).toBe(9);
    expect(days(LEAF)).toHaveClass('field-quiet');
  });

  it('mục cha: cấp dưới co giãn và có cơ hội hoàn tác', async () => {
    show();
    const before = length(TASK);
    await userEvent.clear(days(TASK));
    await userEvent.type(days(TASK), `${before * 2}`);
    await userEvent.tab();
    expect(length(TASK)).toBe(before * 2);
    expect(useData.getState().undo?.kind).toBe('dates');
  });

  it.each(['', '0', '3651', '1.5'])('"%s" bị bỏ, giữ giá trị cũ', async (value) => {
    show();
    const before = length(LEAF);
    await userEvent.clear(days(LEAF));
    if (value) await userEvent.type(days(LEAF), value);
    await userEvent.tab();
    expect(days(LEAF).value).toBe(String(before));
    expect(length(LEAF)).toBe(before);
  });
});
