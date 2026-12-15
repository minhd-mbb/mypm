import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactElement } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useDisplay } from '../../../../shared/lib/display';
import { emptyDiagram, type Diagram } from '../../domain/diagram';
import { addLine, addLink, addShape, addText, formatShape, formatText, patchLine, patchLink, patchShape, patchText } from '../../domain/diagramOps';
import DiagramCanvas, { type DiagramCanvasProps } from './DiagramCanvas';
import { viewFor } from './view';

/** Giữ lại props của React Flow để gọi thẳng các hàm kéo, vì jsdom không mô phỏng được kéo node. */
const flow = vi.hoisted(() => ({ props: null as null | Record<string, any> }));
vi.mock('@xyflow/react', async (original) => {
  const actual = await original<typeof import('@xyflow/react')>();
  const ReactFlow = (props: Record<string, any>) => {
    flow.props = props;
    const Real = actual.ReactFlow as unknown as (p: Record<string, any>) => ReactElement;
    return <Real {...props} />;
  };
  return { ...actual, ReactFlow };
});

const made = addShape(emptyDiagram(), 'rectangle', { x: 100, y: 100 })!;
const data: Diagram = patchShape(made.diagram, made.id, { stroke: 'red', fill: 'blue', text: 'Bước 1' });
const id = made.id;

const props = (over: Partial<DiagramCanvasProps> = {}): DiagramCanvasProps => ({
  data,
  editing: true,
  tool: 'select',
  selected: null,
  resizing: false,
  fitSignal: 0,
  zoom: null,
  centerRef: { current: () => ({ x: 0, y: 0 }) },
  onChange: vi.fn(),
  onSelect: vi.fn(),
  onResizing: vi.fn(),
  onToolDone: vi.fn(),
  ...over,
});
const nodeOf = (nodeId: string) => flow.props!.nodes.find((n: { id: string }) => n.id === nodeId);

beforeEach(() => {
  flow.props = null;
  vi.stubGlobal('ResizeObserver', class { observe() {} unobserve() {} disconnect() {} });
  vi.stubGlobal('DOMMatrixReadOnly', class { m22 = 1; });
});
afterEach(() => {
  vi.unstubAllGlobals();
  useDisplay.setState({ zoom: 1 });
});

describe('vùng vẽ', () => {
  it('xem: không kéo, không nối, không giữ lăn chuột', () => {
    render(<DiagramCanvas {...props({ editing: false })} />);
    expect(flow.props).toMatchObject({
      nodesDraggable: false,
      nodesConnectable: false,
      panOnDrag: false,
      zoomOnScroll: false,
      zoomOnPinch: false,
      zoomOnDoubleClick: false,
      preventScrolling: false,
      deleteKeyCode: null,
    });
  });

  it('nền vùng vẽ trong suốt, để thấy nền khung (theme Tokyo, Grey Paper tô nền React Flow riêng)', () => {
    render(<DiagramCanvas {...props()} />);
    expect(flow.props!.style).toMatchObject({ '--xy-background-color': 'transparent' });
  });

  it('phím mũi tên không dời hình (dời bằng bàn phím sẽ không được ghi)', () => {
    render(<DiagramCanvas {...props()} />);
    expect(flow.props!.disableKeyboardA11y).toBe(true);
  });

  it('chiều cao vùng vẽ lấy từ viewHeight (toàn màn hình), không từ dữ liệu', () => {
    const { container } = render(<DiagramCanvas {...props({ viewHeight: 700 })} />);
    expect((container.firstElementChild as HTMLElement).style.height).toBe('700px');
  });

  it('hết chế độ sửa thì ô gõ chữ đang mở đóng lại và không mở lại khi sửa tiếp', () => {
    const { rerender } = render(<DiagramCanvas {...props({ data: linked })} />);
    act(() => flow.props!.onNodeDoubleClick({}, nodeOf(id)));
    expect(screen.getByRole('textbox', { name: 'Chữ trong hình' })).toBeInTheDocument();
    rerender(<DiagramCanvas {...props({ data: linked, editing: false })} />);
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
    rerender(<DiagramCanvas {...props({ data: linked })} />);
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
  });

  it('sửa: kéo được, bám lưới 10; công cụ đường thẳng thì nền không trượt', () => {
    const { rerender } = render(<DiagramCanvas {...props()} />);
    expect(flow.props).toMatchObject({ nodesDraggable: true, panOnDrag: true, snapToGrid: true, snapGrid: [10, 10] });
    rerender(<DiagramCanvas {...props({ tool: 'line' })} />);
    expect(flow.props!.panOnDrag).toBe(false);
  });

  it('vẽ hình đúng chỗ, đúng loại, màu và chữ', () => {
    const { container } = render(<DiagramCanvas {...props()} />);
    expect(nodeOf(id)).toMatchObject({ position: { x: 20, y: 55 }, width: 160, height: 90 });
    const shape = container.querySelector('[data-kind="rectangle"]')!;
    expect(shape.getAttribute('style')).toContain('--color-mind-red-border');
    expect(shape.getAttribute('style')).toContain('--color-mind-blue-border');
    expect(shape).toHaveTextContent('Bước 1');
  });

  it('kéo xong thì ghi vị trí mới một lần; không xê dịch thì không ghi', () => {
    const onChange = vi.fn();
    const onSelect = vi.fn();
    render(<DiagramCanvas {...props({ onChange, onSelect })} />);
    const node = nodeOf(id);
    act(() => flow.props!.onNodeDragStart({}, node, [node]));
    act(() => flow.props!.onNodeDragStop({}, { ...node, position: { x: 20, y: 55 } }, []));
    expect(onChange).not.toHaveBeenCalled();
    act(() => flow.props!.onNodeDragStop({}, { ...node, position: { x: 130, y: 70 } }, []));
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange.mock.calls[0][0].shapes[0]).toMatchObject({ x: 130, y: 70 });
    expect(onSelect).toHaveBeenCalledWith(id);
  });

  it('bấm hình thì chọn, bấm nền thì bỏ chọn và thôi đổi cỡ', () => {
    const onSelect = vi.fn();
    const onResizing = vi.fn();
    render(<DiagramCanvas {...props({ onSelect, onResizing })} />);
    act(() => flow.props!.onNodeClick({}, nodeOf(id)));
    expect(onSelect).toHaveBeenLastCalledWith(id);
    act(() => flow.props!.onPaneClick({}));
    expect(onSelect).toHaveBeenLastCalledWith(null);
    expect(onResizing).toHaveBeenLastCalledWith(false);
  });

  it('zoom ứng dụng khác 100%: không tự bù zoom (Chrome đã quy đổi, bù thêm sẽ làm lệch điểm nối)', () => {
    useDisplay.setState({ zoom: 1.25 });
    const { container } = render(<DiagramCanvas {...props()} />);
    const root = container.firstElementChild as HTMLElement;
    expect([root.style.zoom, root.style.height]).toEqual(['', '360px']);
    expect(flow.props!.defaultViewport).toEqual({ x: 0, y: 0, zoom: 1 });
  });
});

const second = addShape(data, 'triangle', { x: 400, y: 100 })!;
const triangle = second.id;
const joined = addLink(second.diagram, { shape: id, point: 'right' }, { shape: triangle, point: 'left' })!;
const linked = joined.diagram;

describe('đường nối', () => {
  it('bốn điểm nối đặt trên đường viền của hình', () => {
    const { container } = render(<DiagramCanvas {...props({ data: linked })} />);
    const at = (shape: string, point: string) => {
      const style = (container.querySelector(`[data-id="${shape}"] [data-handleid="${point}"]`) as HTMLElement).style;
      return [style.left, style.top];
    };
    expect([at(id, 'top'), at(id, 'right'), at(id, 'bottom'), at(id, 'left')]).toEqual([
      ['80px', '0px'],
      ['160px', '45px'],
      ['80px', '90px'],
      ['0px', '45px'],
    ]);
    expect([at(triangle, 'left'), at(triangle, 'right')]).toEqual([
      ['30px', '50px'],
      ['90px', '50px'],
    ]);
  });

  it('nối hai hình: thêm đường mũi tên ở điểm thả và chọn nó để hiện bảng', () => {
    const onChange = vi.fn();
    const onSelect = vi.fn();
    render(<DiagramCanvas {...props({ data: linked, onChange, onSelect })} />);
    act(() => flow.props!.onConnect({ source: id, sourceHandle: 'bottom', target: triangle, targetHandle: 'bottom' }));
    const made = onChange.mock.calls[0][0].links[1];
    expect(made).toMatchObject({ from: { shape: id, point: 'bottom' }, to: { shape: triangle, point: 'bottom' }, ends: 'end' });
    expect(onSelect).toHaveBeenLastCalledWith(made.id);
  });

  it('không nối hình với chính nó; nối trùng thì không ghi', () => {
    const onChange = vi.fn();
    render(<DiagramCanvas {...props({ data: linked, onChange })} />);
    expect(flow.props!.isValidConnection({ source: id, target: id })).toBe(false);
    expect(flow.props!.isValidConnection({ source: id, target: triangle })).toBe(true);
    act(() => flow.props!.onConnect({ source: id, sourceHandle: 'right', target: triangle, targetHandle: 'left' }));
    expect(onChange).not.toHaveBeenCalled();
  });

  it.each([
    ['none', false, false],
    ['end', false, true],
    ['start', true, false],
    ['both', true, true],
  ] as const)('kiểu %s: đầu nhọn đúng phía', (ends, start, end) => {
    render(<DiagramCanvas {...props({ data: patchLink(linked, joined.id, { ends, color: 'red' }) })} />);
    const [edge] = flow.props!.edges;
    expect([!!edge.markerStart, !!edge.markerEnd]).toEqual([start, end]);
    if (end) expect(edge.markerEnd.color).toContain('--color-mind-red-border');
  });

  it('bấm vào đường thì chọn', () => {
    const onSelect = vi.fn();
    render(<DiagramCanvas {...props({ data: linked, onSelect })} />);
    act(() => flow.props!.onEdgeClick({}, flow.props!.edges[0]));
    expect(onSelect).toHaveBeenLastCalledWith(joined.id);
  });
});

describe('thao tác trên hình', () => {
  const button = (name: string) => screen.getByRole('button', { name });
  const shown = (over: Partial<DiagramCanvasProps> = {}) => {
    const onChange = vi.fn();
    const onSelect = vi.fn();
    const onResizing = vi.fn();
    render(<DiagramCanvas {...props({ data: linked, selected: id, onChange, onSelect, onResizing, ...over })} />);
    return { onChange, onSelect, onResizing, first: () => onChange.mock.calls[0][0].shapes[0] };
  };

  it('chọn hình thì hiện bảng; xem hoặc không chọn thì không', () => {
    shown();
    expect(screen.getByRole('toolbar', { name: 'Hình' })).toBeInTheDocument();
  });

  it('không chọn thì không có bảng', () => {
    shown({ selected: null });
    expect(screen.queryByRole('toolbar', { name: 'Hình' })).not.toBeInTheDocument();
  });

  it('Đổi hình sang loại khác', async () => {
    const { first } = shown();
    await userEvent.click(button('Đổi hình'));
    await userEvent.click(button('Hình thoi'));
    expect(first()).toMatchObject({ id, kind: 'diamond' });
  });

  it.each([
    ['Màu viền', 'stroke'],
    ['Màu nền', 'fill'],
  ])('%s', async (name, key) => {
    const { first } = shown();
    await userEvent.click(button(name));
    await userEvent.click(screen.getByRole('radio', { name: 'Tím' }));
    expect(first()[key]).toBe('purple');
  });

  it('Nhân bản thì chọn bản mới; Xóa thì mất cả đường nối', async () => {
    const copy = shown();
    await userEvent.click(button('Nhân bản'));
    const made = copy.onChange.mock.calls[0][0].shapes[2];
    expect(copy.onSelect).toHaveBeenLastCalledWith(made.id);
    copy.onChange.mockClear();
    await userEvent.click(button('Xóa'));
    expect([copy.onChange.mock.calls[0][0].shapes.length, copy.onChange.mock.calls[0][0].links]).toEqual([1, []]);
    expect(copy.onSelect).toHaveBeenLastCalledWith(null);
  });

  it('Resize bật chế độ đổi cỡ', async () => {
    const { onResizing } = shown();
    await userEvent.click(button('Resize'));
    expect(onResizing).toHaveBeenCalledWith(true);
  });

  it('đổi cỡ: bốn điểm nối thành điểm kéo, thả thì ghi một lần', () => {
    const { onChange, first } = shown({ resizing: true });
    for (const name of ['Kéo cạnh trên', 'Kéo cạnh phải', 'Kéo cạnh dưới', 'Kéo cạnh trái']) expect(button(name)).toBeInTheDocument();
    const handle = button('Kéo cạnh phải');
    fireEvent.pointerDown(handle, { button: 0, pointerId: 1, clientX: 180, clientY: 100 });
    fireEvent.pointerMove(handle, { pointerId: 1, clientX: 243, clientY: 100 });
    expect(nodeOf(id).width).toBe(220);
    expect(onChange).not.toHaveBeenCalled();
    fireEvent.pointerUp(handle, { pointerId: 1, clientX: 303, clientY: 100 });
    expect(onChange).toHaveBeenCalledTimes(1);
    // Bám lưới 10: tay kéo ở 300.
    expect(first()).toMatchObject({ x: 20, w: 280, h: 90 });
  });

  it('bấm đúp hình để gõ chữ', async () => {
    const { onChange, first } = shown({ selected: null });
    act(() => flow.props!.onNodeDoubleClick({}, nodeOf(id)));
    const box = screen.getByRole('textbox', { name: 'Chữ trong hình' });
    await userEvent.clear(box);
    await userEvent.type(box, 'Xong{Enter}');
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(first().text).toBe('Xong');
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
  });
});

describe('textbox', () => {
  const made = addText(emptyDiagram(), { x: 200, y: 100 })!;
  const tid = made.id;
  const base: Diagram = patchText(made.diagram, tid, { text: 'Chú thích' });
  const boxes = (d: Diagram) => d.texts ?? [];
  const shown = (over: Partial<DiagramCanvasProps> = {}) => {
    const onChange = vi.fn();
    const onSelect = vi.fn();
    const utils = render(<DiagramCanvas {...props({ data: base, selected: tid, onChange, onSelect, ...over })} />);
    return { ...utils, onChange, onSelect, first: () => boxes(onChange.mock.calls[0][0])[0] };
  };
  const button = (name: string) => screen.getByRole('button', { name });
  // jsdom không đo được ô cao theo chữ nên React Flow giữ nó ở visibility: hidden, và tên truy cập của phần tử ẩn là rỗng: tìm theo aria-label.
  const inside = (label: string) => screen.getByLabelText(label);

  it('hiện chữ đúng kiểu và màu nền ô; ô chưa định dạng thì không đặt kiểu riêng', () => {
    const plain = shown({ selected: null, editing: false });
    const style = screen.getByText('Chú thích').style;
    expect([style.fontWeight, style.fontStyle, style.textDecoration, style.fontSize, style.color]).toEqual(['', '', '', '', '']);
    plain.unmount();
    const styled = formatText(patchText(base, tid, { bg: 'yellow' }), tid, { bold: true, italic: true, underline: true, ink: 'purple', size: 20 });
    render(<DiagramCanvas {...props({ data: styled, selected: null, editing: false })} />);
    const text = screen.getByText('Chú thích');
    expect(text).toHaveStyle({ fontWeight: '700', fontStyle: 'italic', textDecoration: 'underline', fontSize: '20px' });
    expect(text.style.color).toContain('--color-mind-purple-border');
    expect(text.closest<HTMLElement>('[data-textbox]')!.style.background).toContain('--color-mind-yellow');
  });

  it('là node loại text, rộng đúng w, không có điểm nối', () => {
    shown();
    expect(nodeOf(tid)).toMatchObject({ type: 'text', position: { x: 120, y: 80 }, width: 160 });
    expect(document.querySelector(`[data-id="${tid}"] .react-flow__handle`)).toBeNull();
  });

  it('chọn khi sửa thì hiện thanh Textbox và hàng Định dạng chữ; xem hoặc không chọn thì không', () => {
    const { unmount } = shown();
    expect(screen.getByRole('toolbar', { name: 'Textbox' })).toBeInTheDocument();
    expect(screen.getByRole('toolbar', { name: 'Định dạng chữ' })).toBeInTheDocument();
    unmount();
    shown({ editing: false });
    expect(screen.queryByRole('toolbar', { name: 'Textbox' })).not.toBeInTheDocument();
  });

  it('Màu nền ô ghi bg; Không màu thì xóa trường', async () => {
    const { onChange, first } = shown();
    await userEvent.click(button('Màu nền ô'));
    await userEvent.click(screen.getByRole('radio', { name: 'Vàng' }));
    expect(first().bg).toBe('yellow');
    onChange.mockClear();
    cleanup();
    const tinted = patchText(base, tid, { bg: 'green' });
    const again = vi.fn();
    render(<DiagramCanvas {...props({ data: tinted, selected: tid, onChange: again })} />);
    await userEvent.click(button('Màu nền ô'));
    await userEvent.click(screen.getByRole('radio', { name: 'Không màu' }));
    expect('bg' in boxes(again.mock.calls[0][0])[0]).toBe(false);
  });

  it('định dạng chữ: Đậm, Nghiêng, Gạch chân, Màu chữ, Tăng, Giảm cỡ', async () => {
    const { onChange, first } = shown();
    await userEvent.click(button('Đậm'));
    expect(first().bold).toBe(true);
    await userEvent.click(button('Nghiêng'));
    expect(boxes(onChange.mock.calls[1][0])[0].italic).toBe(true);
    await userEvent.click(button('Gạch chân'));
    expect(boxes(onChange.mock.calls[2][0])[0].underline).toBe(true);
    await userEvent.click(button('Tăng cỡ chữ'));
    expect(boxes(onChange.mock.calls[3][0])[0].size).toBe(16);
    await userEvent.click(button('Giảm cỡ chữ'));
    expect(boxes(onChange.mock.calls[4][0])[0].size).toBe(12);
    await userEvent.click(button('Màu chữ'));
    await userEvent.click(screen.getByRole('radio', { name: 'Tím' }));
    expect(boxes(onChange.mock.calls[5][0])[0].ink).toBe('purple');
  });

  it('Nhân bản chọn bản mới; Xóa bỏ ô và bỏ chọn', async () => {
    const { onChange, onSelect } = shown();
    await userEvent.click(button('Nhân bản'));
    const copy = boxes(onChange.mock.calls[0][0]);
    expect(copy).toHaveLength(2);
    expect(onSelect).toHaveBeenLastCalledWith(copy[1].id);
    await userEvent.click(button('Xóa'));
    expect(onChange.mock.calls[1][0].texts).toBeUndefined();
    expect(onSelect).toHaveBeenLastCalledWith(null);
  });

  it('bấm đúp để gõ: Enter ghi chữ; Esc bỏ; không đổi thì không ghi', () => {
    const { onChange, first } = shown({ selected: null });
    act(() => flow.props!.onNodeDoubleClick({}, nodeOf(tid)));
    const field = inside('Chữ trong textbox');
    fireEvent.change(field, { target: { value: 'Mới' } });
    fireEvent.keyDown(field, { key: 'Enter' });
    expect(first().text).toBe('Mới');
    onChange.mockClear();
    act(() => flow.props!.onNodeDoubleClick({}, nodeOf(tid)));
    fireEvent.keyDown(inside('Chữ trong textbox'), { key: 'Escape' });
    expect(onChange).not.toHaveBeenCalled();
  });

  it('ô trống khi sửa hiện gợi ý; xem thì không hiện gì', () => {
    const empty = addText(emptyDiagram(), { x: 200, y: 100 })!;
    const { unmount } = render(<DiagramCanvas {...props({ data: empty.diagram, selected: null })} />);
    expect(screen.getByText('Nhập chữ')).toBeInTheDocument();
    unmount();
    render(<DiagramCanvas {...props({ data: empty.diagram, selected: null, editing: false })} />);
    expect(screen.queryByText('Nhập chữ')).not.toBeInTheDocument();
  });

  it('kéo thả ô thì dời, bám lưới; thả về chỗ cũ thì không ghi', () => {
    const { onChange } = shown({ selected: null });
    const node = nodeOf(tid);
    act(() => flow.props!.onNodeDragStop({}, { ...node, position: { x: 120, y: 80 } }, []));
    expect(onChange).not.toHaveBeenCalled();
    act(() => flow.props!.onNodeDragStop({}, { ...node, position: { x: 300, y: 40 } }, []));
    expect(boxes(onChange.mock.calls[0][0])[0]).toMatchObject({ x: 300, y: 40 });
  });

  it('điểm kéo cạnh phải đổi rộng, xem trước rồi ghi một lần khi thả', () => {
    const { onChange, first } = shown();
    const handle = inside('Kéo cạnh phải');
    fireEvent.pointerDown(handle, { button: 0, pointerId: 1, clientX: 280, clientY: 100 });
    fireEvent.pointerMove(handle, { pointerId: 1, clientX: 343, clientY: 100 });
    expect(nodeOf(tid).width).toBe(220);
    expect(onChange).not.toHaveBeenCalled();
    fireEvent.pointerUp(handle, { pointerId: 1, clientX: 403, clientY: 100 });
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(first().w).toBe(280);
  });

  it('không chọn hoặc đang xem thì không có điểm kéo', () => {
    shown({ selected: null });
    expect(screen.queryByLabelText('Kéo cạnh phải')).not.toBeInTheDocument();
  });
});

describe('zoom trong khung', () => {
  const scale = (container: HTMLElement) => Number(/scale\(([\d.]+)\)/.exec(container.querySelector<HTMLElement>('.react-flow__viewport')!.style.transform)?.[1]);
  const zoomed = (op: 'in' | 'out' | 'reset', n: number) => ({ op, n });

  it('Phóng to, Thu nhỏ đi một bước 1,25 lần; Về 100% đưa về 1; không ghi vào dữ liệu', () => {
    const onChange = vi.fn();
    const onZoom = vi.fn();
    const { container, rerender } = render(<DiagramCanvas {...props({ editing: true, onChange, onZoom })} />);
    expect(scale(container)).toBe(1);
    rerender(<DiagramCanvas {...props({ editing: true, onChange, onZoom, zoom: zoomed('in', 1) })} />);
    expect(scale(container)).toBeCloseTo(1.25);
    rerender(<DiagramCanvas {...props({ editing: true, onChange, onZoom, zoom: zoomed('out', 2) })} />);
    rerender(<DiagramCanvas {...props({ editing: true, onChange, onZoom, zoom: zoomed('out', 3) })} />);
    expect(scale(container)).toBeCloseTo(0.8);
    rerender(<DiagramCanvas {...props({ editing: true, onChange, onZoom, zoom: zoomed('reset', 4) })} />);
    expect(scale(container)).toBe(1);
    expect(onChange).not.toHaveBeenCalled();
  });

  it('zoom kẹp trong khoảng 0,25 đến 2 và báo mức zoom hiện tại', () => {
    const onZoom = vi.fn();
    const { container, rerender } = render(<DiagramCanvas {...props({ onZoom })} />);
    for (let n = 1; n <= 6; n++) rerender(<DiagramCanvas {...props({ onZoom, zoom: zoomed('in', n) })} />);
    expect(scale(container)).toBe(2);
    expect(onZoom).toHaveBeenLastCalledWith(2);
    for (let n = 7; n <= 20; n++) rerender(<DiagramCanvas {...props({ onZoom, zoom: zoomed('out', n) })} />);
    expect(scale(container)).toBe(0.25);
    expect(onZoom).toHaveBeenLastCalledWith(0.25);
  });
});

describe('định dạng chữ trong hình', () => {
  const button = (name: string) => screen.getByRole('button', { name });
  const shown = (over: Partial<DiagramCanvasProps> = {}) => {
    const onChange = vi.fn();
    render(<DiagramCanvas {...props({ selected: id, onChange, ...over })} />);
    return { onChange, first: () => onChange.mock.calls[0][0].shapes[0] };
  };

  it('chọn hình thì có thanh Định dạng chữ với đủ nút; không chọn thì không', () => {
    shown();
    const bar = screen.getByRole('toolbar', { name: 'Định dạng chữ' });
    for (const name of ['Đậm', 'Nghiêng', 'Gạch chân', 'Màu chữ', 'Giảm cỡ chữ', 'Tăng cỡ chữ']) expect(within(bar).getByRole('button', { name })).toBeInTheDocument();
  });

  it('không chọn thì không có thanh', () => {
    shown({ selected: null });
    expect(screen.queryByRole('toolbar', { name: 'Định dạng chữ' })).not.toBeInTheDocument();
  });

  it.each([
    ['Đậm', 'bold'],
    ['Nghiêng', 'italic'],
    ['Gạch chân', 'underline'],
  ])('%s: bấm thì bật, ghi đúng một lần', async (name, key) => {
    const on = shown();
    expect(button(name)).toHaveAttribute('aria-pressed', 'false');
    await userEvent.click(button(name));
    expect(on.first()).toMatchObject({ [key]: true });
  });

  it('nút đang bật có aria-pressed và bấm lần nữa thì xóa trường', async () => {
    const styled = formatShape(data, id, { bold: true });
    const off = shown({ data: styled });
    expect(button('Đậm')).toHaveAttribute('aria-pressed', 'true');
    await userEvent.click(button('Đậm'));
    expect('bold' in off.first()).toBe(false);
  });

  it('Màu chữ chọn màu thì ghi ink', async () => {
    const { first } = shown();
    await userEvent.click(button('Màu chữ'));
    await userEvent.click(screen.getByRole('radio', { name: 'Tím' }));
    expect(first().ink).toBe('purple');
  });

  it('Tăng cỡ chữ đi một bước 2 (14 → 16)', async () => {
    const up = shown();
    await userEvent.click(button('Tăng cỡ chữ'));
    expect(up.first().size).toBe(16);
  });

  it('khóa nút ở hai đầu khoảng cỡ chữ', () => {
    const { unmount } = render(<DiagramCanvas {...props({ selected: id, data: formatShape(data, id, { size: 32 }) })} />);
    expect(button('Tăng cỡ chữ')).toBeDisabled();
    expect(button('Giảm cỡ chữ')).toBeEnabled();
    unmount();
    render(<DiagramCanvas {...props({ selected: id, data: formatShape(data, id, { size: 10 }) })} />);
    expect(button('Giảm cỡ chữ')).toBeDisabled();
  });

  it('chữ hiển thị đúng kiểu, cả ở ô gõ', () => {
    const styled = formatShape(data, id, { bold: true, italic: true, underline: true, ink: 'purple', size: 20 });
    render(<DiagramCanvas {...props({ data: styled })} />);
    const text = screen.getByText('Bước 1');
    expect(text).toHaveStyle({ fontWeight: '700', fontStyle: 'italic', textDecoration: 'underline', fontSize: '20px' });
    expect(text.style.color).toContain('--color-mind-purple-border');
    act(() => flow.props!.onNodeDoubleClick({}, nodeOf(id)));
    const box = screen.getByRole('textbox', { name: 'Chữ trong hình' });
    expect(box).toHaveStyle({ fontWeight: '700', fontStyle: 'italic', fontSize: '20px' });
  });

  it('hình chưa định dạng: không đặt kiểu riêng', () => {
    render(<DiagramCanvas {...props()} />);
    const style = screen.getByText('Bước 1').style;
    expect([style.fontWeight, style.fontStyle, style.textDecoration, style.fontSize, style.color]).toEqual(['', '', '', '', '']);
  });
});

describe('đường thẳng rời', () => {
  const button = (name: string) => screen.getByRole('button', { name });
  const made = addLine(emptyDiagram(), { x: 40, y: 120 }, { x: 140, y: 60 })!;
  const lineId = made.id;
  const withLine = patchLine(made.diagram, lineId, { color: 'green' });
  const shown = (over: Partial<DiagramCanvasProps> = {}) => {
    const onChange = vi.fn();
    const onSelect = vi.fn();
    const onToolDone = vi.fn();
    const view = render(<DiagramCanvas {...props({ data: withLine, onChange, onSelect, onToolDone, ...over })} />);
    return { onChange, onSelect, onToolDone, ...view, line: () => onChange.mock.calls[0][0].lines[0] };
  };
  const draw = (container: HTMLElement, from: [number, number], to: [number, number]) => {
    const pad = container.querySelector('[data-draw-line]')!;
    fireEvent.pointerDown(pad, { button: 0, pointerId: 1, clientX: from[0], clientY: from[1] });
    fireEvent.pointerMove(pad, { pointerId: 1, clientX: to[0], clientY: to[1] });
    fireEvent.pointerUp(pad, { pointerId: 1, clientX: to[0], clientY: to[1] });
  };

  it('vẽ thành khung bao hai đầu, nét xanh; không bắt chuột ngoài nét', () => {
    const { container } = shown();
    expect(nodeOf(lineId)).toMatchObject({ type: 'line', position: { x: 40, y: 60 }, width: 100, height: 60 });
    expect(nodeOf(lineId).className).toContain('pointer-events-none');
    expect(container.querySelector('[data-line]')!.getAttribute('style')).toContain('--color-mind-green-border');
  });

  it('có công cụ đường thẳng thì kéo trên nền vẽ đường, xong thì tắt công cụ', () => {
    const { container, onChange, onSelect, onToolDone, line } = shown({ data: emptyDiagram(), tool: 'line' });
    draw(container, [43, 38], [141, 92]);
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(line()).toMatchObject({ x1: 40, y1: 40, x2: 140, y2: 90, ends: 'none', color: null });
    expect(onSelect).toHaveBeenLastCalledWith(line().id);
    expect(onToolDone).toHaveBeenCalledTimes(1);
  });

  it('kéo ngắn thì không tạo đường nhưng vẫn tắt công cụ; chưa chọn công cụ thì không có tấm vẽ', () => {
    const { container, onChange, onToolDone } = shown({ data: emptyDiagram(), tool: 'line' });
    draw(container, [40, 40], [44, 44]);
    expect(onChange).not.toHaveBeenCalled();
    expect(onToolDone).toHaveBeenCalledTimes(1);
    expect(render(<DiagramCanvas {...props()} />).container.querySelector('[data-draw-line]')).toBeNull();
  });

  it('kéo thân thì dời cả đường; không xê dịch thì không ghi', () => {
    const { onChange, line } = shown();
    const node = nodeOf(lineId);
    act(() => flow.props!.onNodeDragStop({}, { ...node, position: { x: 40, y: 60 } }, []));
    expect(onChange).not.toHaveBeenCalled();
    act(() => flow.props!.onNodeDragStop({}, { ...node, position: { x: 60, y: 80 } }, []));
    expect(line()).toMatchObject({ x1: 60, y1: 140, x2: 160, y2: 80 });
  });

  it('đang chọn thì có hai điểm kéo đầu; kéo một đầu chỉ đổi đầu đó, thả thì ghi một lần', () => {
    const { onChange, line } = shown({ selected: lineId });
    const second = button('Kéo đầu cuối');
    expect(button('Kéo đầu đầu')).toBeInTheDocument();
    fireEvent.pointerDown(second, { button: 0, pointerId: 1, clientX: 140, clientY: 60 });
    fireEvent.pointerMove(second, { pointerId: 1, clientX: 200, clientY: 30 });
    expect(onChange).not.toHaveBeenCalled();
    fireEvent.pointerUp(second, { pointerId: 1, clientX: 203, clientY: 31 });
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(line()).toMatchObject({ x1: 40, y1: 120, x2: 200, y2: 30 });
  });

  it('bảng của đường rời: kiểu đầu, màu, xóa', async () => {
    const { onChange, onSelect } = shown({ selected: lineId });
    await userEvent.click(button('Hai đầu'));
    expect(onChange.mock.calls[0][0].lines[0].ends).toBe('both');
    await userEvent.click(button('Màu đường'));
    await userEvent.click(screen.getByRole('radio', { name: 'Đỏ' }));
    expect(onChange.mock.calls[1][0].lines[0].color).toBe('red');
    await userEvent.click(button('Xóa'));
    expect(onChange.mock.calls[2][0].lines).toEqual([]);
    expect(onSelect).toHaveBeenLastCalledWith(null);
  });
});

describe('viewFor', () => {
  it('vừa khung thì giữ nguyên gốc; tràn khung thì thu lại và căn giữa', () => {
    expect(viewFor(data, 800, 360)).toEqual({ x: 0, y: 0, zoom: 1 });
    expect(viewFor(emptyDiagram(), 800, 360)).toEqual({ x: 0, y: 0, zoom: 1 });
    const wide = addShape(data, 'square', { x: 1000, y: 100 })!.diagram;
    const view = viewFor(wide, 516, 360);
    // Nội dung từ x 20 đến 1050 (rộng 1030), khung còn 484 sau khi trừ lề.
    expect(view.zoom).toBeCloseTo(484 / 1030);
    expect(view.x + 20 * view.zoom).toBeCloseTo(16);
  });

  it('tính cả ô chữ: ô nằm ngoài khung thì thu lại cho thấy cả ô', () => {
    const far = addText(emptyDiagram(), { x: 1400, y: 100 })!.diagram;
    // Ô rộng 160 tâm x 1400 (từ 1320 đến 1480) nằm ngoài khung 516: căn ô vào giữa khung, không phóng quá 100%.
    const view = viewFor(far, 516, 360);
    expect(view.zoom).toBe(1);
    expect(view.x + 1320).toBeCloseTo((516 - 160) / 2);
    const mixed = addText(data, { x: 1400, y: 100 })!.diagram;
    expect(viewFor(mixed, 516, 360).zoom).toBeLessThan(1);
  });
});
