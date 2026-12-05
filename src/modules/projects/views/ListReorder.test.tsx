import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useMemo } from 'react';
import { MemoryRouter } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useFloatMessages } from '../../../shared/lib/floatMessage';
import { resetStore } from '../../../test/api';
import { NO_FILTER } from '../domain/filter';
import { orderTree } from '../domain/order';
import { buildTree } from '../domain/tree';
import { useData } from '../store/data';
import { useProjectsUi } from '../store/ui';
import { ListView } from './ListView';

const EPIC = 's1-p1-e1';
const T1 = `${EPIC}-t1`;
// Bốn Subtask của T1 theo ngày bắt đầu: U2, U4, U1, U3.
const [U1, U2, U3, U4] = [1, 2, 3, 4].map((n) => `${T1}-u${n}`);
// Năm Task của Epic theo ngày bắt đầu.
const [K1, K5, K2, K3, K4] = [1, 5, 2, 3, 4].map((n) => `${EPIC}-t${n}`);

function View() {
  const items = useData((s) => s.items);
  const order = useProjectsUi((s) => s.order);
  const tree = useMemo(() => orderTree(buildTree(items), order), [items, order]);
  return <ListView tree={tree} />;
}
const show = (scope: string) =>
  render(
    <MemoryRouter initialEntries={[`/projects/list?scope=${scope}`]}>
      <View />
    </MemoryRouter>,
  );
const rowEl = (id: string) => document.querySelector<HTMLTableRowElement>(`tr[data-reorder-row="${id}"]`)!;
const rowIds = () => [...document.querySelectorAll('tr[data-reorder-row]')].map((tr) => tr.getAttribute('data-reorder-row'));
const handle = (id: string) => within(rowEl(id)).getByRole('button', { name: /^Đổi thứ tự / });
const stored = (key: string) => useProjectsUi.getState().order[key];
/** Mỗi dòng cao 40px, dòng đầu bắt đầu ở y = 100. */
const layout = () =>
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (this: Element) {
    if (this.hasAttribute('data-reorder-area')) {
      return { x: 0, y: 0, top: 0, bottom: 1000, left: 0, right: 1000, width: 1000, height: 1000, toJSON: () => ({}) };
    }
    const index = rowIds().indexOf(this.getAttribute('data-reorder-row'));
    const top = 100 + Math.max(index, 0) * 40;
    return { x: 0, y: top, top, bottom: top + 40, left: 0, right: 100, width: 100, height: 40, toJSON: () => ({}) };
  });
const center = (index: number) => 120 + index * 40;

beforeEach(() => {
  resetStore();
  useProjectsUi.setState({ expanded: {}, focus: {}, order: {}, filter: NO_FILTER });
  // jsdom chưa có bắt con trỏ.
  HTMLElement.prototype.setPointerCapture = () => {};
});

describe('Danh sách: tay nắm đổi thứ tự', () => {
  it('mỗi mục có tay nắm tên đọc được; mục duy nhất cùng cha đang hiện thì không có', () => {
    show(T1);
    expect(rowIds()).toEqual([T1, U2, U4, U1, U3]);
    expect(within(rowEl(T1)).queryByRole('button', { name: /^Đổi thứ tự / })).not.toBeInTheDocument();
    expect(handle(U1)).toHaveAccessibleName(`Đổi thứ tự ${useData.getState().items[U1].name}`);
  });

  it('mũi tên lên dời mục một chỗ, TT đổi theo, focus ở lại tay nắm, có thông báo', async () => {
    show(T1);
    handle(U1).focus();
    await userEvent.keyboard('{ArrowUp}');
    expect(rowIds()).toEqual([T1, U2, U1, U4, U3]);
    expect(stored(T1)).toEqual([U2, U1, U4, U3]);
    expect(rowEl(U1).cells[0]).toHaveTextContent('1.2');
    expect(handle(U1)).toHaveFocus();
    expect(useFloatMessages.getState().items.at(-1)).toMatchObject({ content: expect.stringContaining('Đã dời'), highlight: 'success', timeout: 5 });
  });

  it('mũi tên xuống: focus vẫn ở tay nắm của mục vừa dời dù React gỡ rồi gắn lại dòng (React tự khôi phục focus)', async () => {
    show(T1);
    const original = handle(U2);
    original.focus();
    // Trình duyệt thật bỏ focus của phần tử bị gỡ ra rồi gắn lại; jsdom không làm vậy nên mô phỏng ở chỗ React dời nút.
    const body = document.querySelector('tbody')!;
    const insertBefore = body.insertBefore.bind(body);
    body.insertBefore = ((node: Node, ref: Node | null) => {
      if (node.contains(document.activeElement)) (document.activeElement as HTMLElement).blur();
      return insertBefore(node, ref);
    }) as typeof body.insertBefore;
    await userEvent.keyboard('{ArrowDown}');
    expect(rowIds()).toEqual([T1, U4, U2, U1, U3]);
    await waitFor(() => expect(handle(U2)).toHaveFocus());
  });

  it('mũi tên xuống; ở cuối thì không đổi gì và không lưu', async () => {
    show(T1);
    handle(U2).focus();
    await userEvent.keyboard('{ArrowDown}');
    expect(rowIds()).toEqual([T1, U4, U2, U1, U3]);
    handle(U3).focus();
    await userEvent.keyboard('{ArrowDown}');
    expect(rowIds()).toEqual([T1, U4, U2, U1, U3]);
    expect(stored(T1)).toEqual([U4, U2, U1, U3]);
  });

  it('đầu danh sách mà mũi tên lên thì không lưu gì', async () => {
    show(T1);
    handle(U2).focus();
    await userEvent.keyboard('{ArrowUp}');
    expect(stored(T1)).toBeUndefined();
  });

  it('mục cha dời cùng cấp dưới của nó', async () => {
    useProjectsUi.setState({ expanded: { [`list:${K5}`]: true } });
    show(EPIC);
    const kids = rowIds().filter((id) => id!.startsWith(`${K5}-`));
    expect(kids).toHaveLength(4);
    expect(rowIds()).toEqual([EPIC, K1, K5, ...kids, K2, K3, K4]);
    handle(K5).focus();
    await userEvent.keyboard('{ArrowDown}');
    expect(rowIds()).toEqual([EPIC, K1, K2, K5, ...kids, K3, K4]);
    expect(stored(EPIC)).toEqual([K1, K2, K5, K3, K4]);
  });

  it('kéo bằng chuột: thả giữa hai dòng, có vạch thả và dòng đang kéo mờ', () => {
    layout();
    show(T1);
    fireEvent.pointerDown(handle(U1), { button: 0, clientY: center(3), pointerType: 'mouse' });
    fireEvent.pointerMove(handle(U1), { clientY: 150 });
    expect(rowEl(U2)).toHaveAttribute('data-drop', 'top');
    expect(rowEl(U1).className).toContain('opacity-50');
    fireEvent.pointerUp(handle(U1), { clientY: 150 });
    expect(rowIds()).toEqual([T1, U1, U2, U4, U3]);
    expect(stored(T1)).toEqual([U1, U2, U4, U3]);
    expect(document.querySelector('[data-drop]')).toBeNull();
  });

  it('thả xuống dưới mọi mục cùng cha thì ra cuối, vạch ở dưới mục cuối', () => {
    layout();
    show(T1);
    fireEvent.pointerDown(handle(U1), { button: 0, clientY: center(3), pointerType: 'mouse' });
    fireEvent.pointerMove(handle(U1), { clientY: 500 });
    expect(rowEl(U3)).toHaveAttribute('data-drop', 'bottom');
    fireEvent.pointerUp(handle(U1), { clientY: 500 });
    expect(rowIds()).toEqual([T1, U2, U4, U3, U1]);
  });

  it('thả ngoài khung bảng (thanh công cụ, ngoài cửa sổ) thì không đổi thứ tự', () => {
    layout();
    show(T1);
    fireEvent.pointerDown(handle(U1), { button: 0, clientY: center(3), pointerType: 'mouse' });
    fireEvent.pointerMove(handle(U1), { clientY: -40 });
    expect(document.querySelector('[data-drop]')).toBeNull();
    fireEvent.pointerUp(handle(U1), { clientY: -40 });
    expect(stored(T1)).toBeUndefined();
    fireEvent.pointerDown(handle(U1), { button: 0, clientY: center(3), pointerType: 'mouse' });
    fireEvent.pointerUp(handle(U1), { clientX: 5000, clientY: 150 });
    expect(stored(T1)).toBeUndefined();
    expect(rowIds()).toEqual([T1, U2, U4, U1, U3]);
  });

  it('thả đúng chỗ cũ thì không lưu gì', () => {
    layout();
    show(T1);
    fireEvent.pointerDown(handle(U1), { button: 0, clientY: center(3), pointerType: 'mouse' });
    fireEvent.pointerUp(handle(U1), { clientY: center(3) + 5 });
    expect(stored(T1)).toBeUndefined();
  });

  it('Esc hoặc hủy con trỏ khi đang kéo thì không đổi gì', () => {
    layout();
    show(T1);
    fireEvent.pointerDown(handle(U1), { button: 0, clientY: center(3), pointerType: 'mouse' });
    fireEvent.pointerMove(handle(U1), { clientY: 150 });
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(document.querySelector('[data-drop]')).toBeNull();
    fireEvent.pointerUp(handle(U1), { clientY: 150 });
    expect(stored(T1)).toBeUndefined();
    fireEvent.pointerDown(handle(U1), { button: 0, clientY: center(3), pointerType: 'mouse' });
    fireEvent.pointerMove(handle(U1), { clientY: 150 });
    fireEvent.pointerCancel(handle(U1));
    fireEvent.pointerUp(handle(U1), { clientY: 150 });
    expect(stored(T1)).toBeUndefined();
  });

  it('nút phải chuột, cảm ứng không bắt đầu kéo', () => {
    layout();
    show(T1);
    fireEvent.pointerDown(handle(U1), { button: 2, clientY: center(3), pointerType: 'mouse' });
    fireEvent.pointerDown(handle(U1), { button: 0, clientY: center(3), pointerType: 'touch' });
    fireEvent.pointerMove(handle(U1), { clientY: 150 });
    expect(document.querySelector('[data-drop]')).toBeNull();
  });

  it('đang lọc: thả cuối không đẩy mục qua mục đang bị ẩn', () => {
    layout();
    // U3 đang Hold, các mục khác To Do: lọc To Do ẩn U3.
    act(() => {
      for (const id of [U1, U2, U4]) useData.getState().update(id, { status: 'todo' });
      useData.getState().update(U3, { status: 'pending' });
    });
    show(T1);
    act(() => useProjectsUi.getState().toggleStatusFilter('todo'));
    expect(rowIds()).not.toContain(U3);
    const shown = rowIds();
    fireEvent.pointerDown(handle(shown[1]!), { button: 0, clientY: center(1), pointerType: 'mouse' });
    fireEvent.pointerMove(handle(shown[1]!), { clientY: 900 });
    fireEvent.pointerUp(handle(shown[1]!), { clientY: 900 });
    // U2 đứng sau mục đang thấy cuối cùng (U1), còn U3 ẩn vẫn ở cuối.
    expect(stored(T1)).toEqual([U4, U1, U2, U3]);
  });
});

describe('Danh sách: nút Đặt lại thứ tự', () => {
  it('có nút cạnh "Mở đến"; bật khi phạm vi có thứ tự tự xếp, bấm đồng ý thì về theo ngày', async () => {
    show(T1);
    const button = screen.getByRole('button', { name: 'Đặt lại thứ tự' });
    expect(button).toBeDisabled();
    handle(U1).focus();
    await userEvent.keyboard('{ArrowUp}');
    expect(rowIds()).toEqual([T1, U2, U1, U4, U3]);
    expect(button).toBeEnabled();
    await userEvent.click(button);
    await userEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Đặt lại' }));
    expect(rowIds()).toEqual([T1, U2, U4, U1, U3]);
    expect(stored(T1)).toBeUndefined();
  });
});
