import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useMemo } from 'react';
import { MemoryRouter, useLocation } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { resetStore, type FakeApi } from '../../../test/api';
import { useFloatMessages } from '../../../shared/lib/floatMessage';
import { useNotice } from '../../../shared/lib/notice';
import { NO_FILTER } from '../domain/filter';
import { buildTree } from '../domain/tree';
import { queue, useData } from '../store/data';
import { useProjectsUi } from '../store/ui';
import MindmapView from './MindmapView';

const EPIC = 's1-p1-e1';
const TASK = `${EPIC}-t1`;

let search = '';
function Probe() {
  search = useLocation().search;
  return null;
}
function View() {
  const items = useData((s) => s.items);
  const tree = useMemo(() => buildTree(items), [items]);
  return <MindmapView tree={tree} />;
}
const show = (scope = EPIC) =>
  render(
    <MemoryRouter initialEntries={[`/projects/mindmap?scope=${scope}`]}>
      <View />
      <Probe />
    </MemoryRouter>,
  );

let api: FakeApi;
const name = (id: string) => useData.getState().items[id].name;
// Nút của React Flow ẩn cho tới khi đo được kích thước; jsdom không đo nên tìm cả phần tử ẩn.
const button = (label: string) => screen.getByRole('button', { name: label, hidden: true });
const card = (container: HTMLElement, id: string) => container.querySelector<HTMLElement>(`[data-card="${id}"]`)!;
const title = (id: string) => button(`Sửa tên ${name(id)}`);
const input = () => screen.queryByRole<HTMLInputElement>('textbox', { name: 'Tên mục', hidden: true });

beforeEach(() => {
  api = resetStore();
  useNotice.setState({ notice: null });
  useProjectsUi.setState({ expanded: {}, filter: NO_FILTER });
  // jsdom chưa có hai API này, React Flow cần để dựng nút.
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
    },
  );
  vi.stubGlobal(
    'DOMMatrixReadOnly',
    class {
      m22 = 1;
    },
  );
});
afterEach(() => vi.unstubAllGlobals());

describe('Mindmap: thêm node', () => {
  const add = (parent = TASK) => fireEvent.click(button(`Thêm Subtask vào ${name(parent)}`));
  const added = () => queue.changes().flatMap((c) => (c.op === 'create' ? [c.id] : []));
  const flush = () => act(async () => void (await queue.flush()));

  it('bấm + hiện node ngay, chưa gọi API, ô tên mở sẵn và chọn hết chữ', async () => {
    const { container } = show();
    add();
    const [id] = added();
    expect(buildTree(useData.getState().items).byId[TASK].childIds).toContain(id);
    expect(card(container, id)).toHaveAttribute('data-selected', 'true');
    const field = input()!;
    await waitFor(() => expect(field).toHaveFocus());
    expect([field.value, field.selectionStart, field.selectionEnd]).toEqual(['Subtask mới', 0, 'Subtask mới'.length]);
    expect(api.sent).toEqual([]);
    expect(api.attempts).toEqual([]);
    expect(search).toBe(`?scope=${EPIC}`);
  });

  it('đưa mục mới vào giữa khung', async () => {
    const { container } = show();
    add();
    const [id] = added();
    const view = () => container.querySelector<HTMLElement>('.react-flow__viewport')!.style.transform;
    await waitFor(() => {
      const node = card(container, id).closest<HTMLElement>('.react-flow__node')!;
      const [x, y] = node.style.transform.match(/-?[\d.]+(?=px)/g)!.map(Number);
      // jsdom không đo được khung nên React Flow coi là 500×500, tâm (250, 250); nút rộng 240, cao 64.
      expect(view().replace(/ /g, "")).toBe(`translate(${250 - (x + 120)}px,${250 - (y + 32)}px)scale(1)`);
    });
  });

  it('bấm + hai lần tạo hai node', () => {
    show();
    add();
    add();
    expect(new Set(added()).size).toBe(2);
  });

  it('gõ tên rồi Enter: chờ 15 giây, gửi một gói gồm create và patch tên', async () => {
    show();
    add();
    const [id] = added();
    await userEvent.clear(input()!);
    await userEvent.type(input()!, 'Khảo sát{Enter}');
    expect(name(id)).toBe('Khảo sát');
    expect(api.sent).toEqual([]);
    const wait = queue.status().dueAt! - Date.now();
    expect(wait).toBeGreaterThan(14000);
    expect(wait).toBeLessThanOrEqual(15000);
    await flush();
    expect(api.sent).toHaveLength(1);
    expect(api.sent[0]).toEqual([
      expect.objectContaining({ op: 'create', id, parentId: TASK }),
      { op: 'patch', id, fields: { name: 'Khảo sát' } },
    ]);
  });

  it('mở chi tiết thì lưu ngay', async () => {
    show();
    add();
    fireEvent.click(button(`Mở chi tiết ${name(TASK)}`));
    await waitFor(() => expect(api.sent).toHaveLength(1));
  });

  it('rời view thì lưu ngay', async () => {
    const { unmount } = show();
    add();
    unmount();
    await waitFor(() => expect(api.sent).toHaveLength(1));
  });

  it('API từ chối thì node biến mất, báo lý do', async () => {
    show();
    api.createError = 'Mã mục đã tồn tại.';
    const before = Object.keys(useData.getState().items).length;
    add();
    await flush();
    await waitFor(() => expect(Object.keys(useData.getState().items)).toHaveLength(before));
    expect(useFloatMessages.getState().items.at(-1)).toMatchObject({ content: 'Mã mục đã tồn tại.', highlight: 'error', timeout: 5 });
  });

  it('phản hồi lưu về khi đang gõ: ô giữ chữ và focus, mục nhận số', async () => {
    show();
    add();
    const [id] = added();
    const field = input()!;
    await waitFor(() => expect(field).toHaveFocus());
    await userEvent.clear(field);
    await userEvent.type(field, 'Đang gõ dở');
    await flush();
    await waitFor(() => expect(useData.getState().items[id].no).toBe(90));
    expect(input()).toBe(field);
    expect(field).toHaveFocus();
    expect(field.value).toBe('Đang gõ dở');
  });

  it('Enter khi bộ gõ đang ghép chữ không đóng ô', () => {
    show();
    add();
    fireEvent.keyDown(input()!, { key: 'Enter', isComposing: true });
    expect(input()).toBeInTheDocument();
  });

  it('đang lọc làm mục mới bị ẩn thì báo', () => {
    useData.getState().update(`${TASK}-u1`, { status: 'done' });
    useProjectsUi.setState({ filter: { statuses: ['done'], urgent: false } });
    show();
    add();
    expect(useFloatMessages.getState().items.at(-1)).toMatchObject({
      content: 'Đã thêm Subtask “Subtask mới”, đang bị bộ lọc ẩn',
      highlight: 'warning',
      timeout: 5,
    });
  });

  it('node Space vẫn mở bảng thêm vì Project cần key', () => {
    show('s1');
    fireEvent.click(button(`Thêm Project vào ${name('s1')}`));
    expect(search).toContain('new=s1');
    expect(queue.changes()).toEqual([]);
  });
});

describe('Mindmap: sửa tên trên node', () => {
  // Không dùng userEvent cho nút này: sự kiện mousedown giả của nó thiếu `view`, d3-drag của React Flow vấp.
  const edit = async () => {
    fireEvent.click(title(TASK));
    return input()!;
  };

  it('bấm tên thì hiện ô nhập chọn sẵn chữ, không mở bảng chi tiết', async () => {
    show();
    const old = name(TASK);
    const field = await edit();
    expect(field).toHaveFocus();
    expect([field.value, field.selectionStart, field.selectionEnd]).toEqual([old, 0, old.length]);
    expect(search).toBe(`?scope=${EPIC}`);
  });

  it.each(['Enter', 'rời ô'])('%s thì lưu', async (how) => {
    show();
    const field = await edit();
    await userEvent.clear(field);
    await userEvent.type(field, '  Khảo sát  ');
    if (how === 'Enter') await userEvent.keyboard('{Enter}');
    else fireEvent.blur(field);
    expect(name(TASK)).toBe('Khảo sát');
    expect(input()).not.toBeInTheDocument();
  });

  it.each([
    ['Esc', 'Đổi{Escape}'],
    ['tên trống', '   {Enter}'],
  ])('%s thì giữ tên cũ', async (_, keys) => {
    show();
    const old = name(TASK);
    const field = await edit();
    await userEvent.clear(field);
    await userEvent.type(field, keys);
    expect(name(TASK)).toBe(old);
    expect(input()).not.toBeInTheDocument();
  });

  it('bấm chỗ khác trên node thì chọn và mở cấp ngay dưới, không mở bảng; bấm lại thì đóng', async () => {
    const { container } = show();
    expect(card(container, `${TASK}-u1`)).toBeNull();
    fireEvent.click(card(container, TASK));
    expect(card(container, TASK)).toHaveAttribute('data-selected', 'true');
    expect(card(container, `${TASK}-u1`)).not.toBeNull();
    expect(search).toBe(`?scope=${EPIC}`);
    fireEvent.click(card(container, TASK));
    // Node đang thu về còn hiện cho tới khi hết chuyển động, nhưng không bấm được.
    expect(card(container, `${TASK}-u1`).closest<HTMLElement>('.react-flow__node')!.style.pointerEvents).toBe('none');
    await waitFor(() => expect(card(container, `${TASK}-u1`)).toBeNull());
  });

  it('bấm node lá thì chỉ chọn', () => {
    const { container } = show(TASK);
    // Gốc phạm vi đã mở sẵn nên node lá đang hiện.
    const leaf = `${TASK}-u1`;
    fireEvent.click(card(container, leaf));
    expect(card(container, leaf)).toHaveAttribute('data-selected', 'true');
    expect(search).toBe(`?scope=${TASK}`);
  });

  it('nút bút mở bảng chi tiết', () => {
    const { container } = show();
    fireEvent.click(button(`Mở chi tiết ${name(TASK)}`));
    expect(search).toContain(`item=${TASK}`);
    expect(card(container, TASK)).toHaveAttribute('data-selected', 'true');
    expect(card(container, `${TASK}-u1`)).toBeNull();
  });

  it('nút "Mở đến" sáng theo cấp sâu nhất đang hiện', () => {
    const { container } = show();
    const level = (label: string) => screen.getByRole('button', { name: label });
    expect(level('Task')).toHaveAttribute('aria-pressed', 'true');
    expect(level('Subtask')).toHaveAttribute('aria-pressed', 'false');
    fireEvent.click(card(container, TASK));
    expect(level('Subtask')).toHaveAttribute('aria-pressed', 'true');
    expect(level('Task')).toHaveAttribute('aria-pressed', 'false');
    fireEvent.click(button(`Đóng nhánh ${name(TASK)}`));
    expect(level('Task')).toHaveAttribute('aria-pressed', 'true');
  });
});

describe('Mindmap: tìm và căn node', () => {
  const box = () => screen.getByRole('combobox', { name: 'Tìm node' });
  const options = () => screen.queryAllByRole('option');
  const center = () => screen.getByRole<HTMLButtonElement>('button', { name: 'Căn node' });
  const SUB = `${EPIC}-t3-u2`;
  const rename = () => act(() => void useData.getState().updateText(SUB, { name: 'Đối soát hoá đơn' }));

  it('gõ không dấu thấy kết quả kèm cấp và tên cha', async () => {
    show();
    rename();
    await userEvent.type(box(), 'doi soat');
    expect(options()).toHaveLength(1);
    expect(options()[0]).toHaveTextContent('Đối soát hoá đơn');
    expect(options()[0]).toHaveTextContent('Subtask');
    expect(options()[0]).toHaveTextContent(name(`${EPIC}-t3`));
  });

  it.each(['chuột', 'bàn phím'])('chọn bằng %s thì mở nhánh, đánh dấu chọn, không mở bảng', async (how) => {
    const { container } = show();
    rename();
    expect(card(container, SUB)).toBeNull();
    await userEvent.type(box(), 'doi soat');
    if (how === 'chuột') await userEvent.click(options()[0]);
    else await userEvent.keyboard('{ArrowDown}{Enter}');
    await waitFor(() => expect(card(container, SUB)).toHaveAttribute('data-selected', 'true'));
    expect(options()).toEqual([]);
    expect(search).toBe(`?scope=${EPIC}`);
  });

  it('mũi tên chuyển giữa các kết quả', async () => {
    show();
    await userEvent.type(box(), 'a');
    const active = () => options().findIndex((o) => o.getAttribute('aria-selected') === 'true');
    expect(active()).toBe(0);
    await userEvent.keyboard('{ArrowDown}{ArrowDown}{ArrowUp}');
    expect(active()).toBe(1);
    expect(box()).toHaveAttribute('aria-activedescendant', options()[1].id);
  });

  it('không có kết quả thì báo; Esc đóng danh sách', async () => {
    show();
    await userEvent.type(box(), 'zzzz');
    expect(screen.getByText('Không tìm thấy')).toBeInTheDocument();
    await userEvent.keyboard('{Escape}');
    expect(screen.queryByText('Không tìm thấy')).not.toBeInTheDocument();
  });

  it('Căn node khóa khi chưa chọn node nào', () => {
    const { container } = show();
    expect(center()).toBeDisabled();
    fireEvent.click(card(container, TASK));
    expect(center()).toBeEnabled();
  });
});

describe('Mindmap: toàn màn hình', () => {
  const full = (container: HTMLElement) => container.querySelector('[data-fullscreen="true"]') !== null;
  const press = (label: string) => userEvent.click(screen.getByRole('button', { name: label }));

  it('bật rồi tắt bằng nút', async () => {
    const { container } = show();
    expect(full(container)).toBe(false);
    await press('Toàn màn hình');
    expect(full(container)).toBe(true);
    await press('Thoát toàn màn hình');
    expect(full(container)).toBe(false);
  });

  it('Esc thoát, thông báo kết quả vẫn thấy khi đang toàn màn hình', async () => {
    const { container } = show();
    await press('Toàn màn hình');
    act(() => useNotice.getState().show('Báo thử'));
    expect(screen.getByRole('status')).toHaveTextContent('Báo thử');
    await userEvent.keyboard('{Escape}');
    expect(full(container)).toBe(false);
  });

  it('đang mở bảng chi tiết thì Esc không thoát toàn màn hình', async () => {
    const { container } = show();
    await press('Toàn màn hình');
    fireEvent.click(button(`Mở chi tiết ${name(TASK)}`));
    await userEvent.keyboard('{Escape}');
    expect(full(container)).toBe(true);
  });

  it('Esc trong ô sửa tên chỉ bỏ sửa', async () => {
    const { container } = show();
    await press('Toàn màn hình');
    fireEvent.click(title(TASK));
    await userEvent.keyboard('{Escape}');
    expect(input()).not.toBeInTheDocument();
    expect(full(container)).toBe(true);
  });

  it('Esc đóng kết quả tìm trước', async () => {
    const { container } = show();
    await press('Toàn màn hình');
    await userEvent.type(screen.getByRole('combobox', { name: 'Tìm node' }), 'a');
    await userEvent.keyboard('{Escape}');
    expect(screen.queryAllByRole('option')).toEqual([]);
    expect(full(container)).toBe(true);
  });
});
