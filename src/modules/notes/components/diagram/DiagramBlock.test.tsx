import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { Editor } from '@tiptap/core';
import { createPortal } from 'react-dom';
import { EditorContent, useEditor } from '@tiptap/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { emptyDiagram, type Diagram } from '../../domain/diagram';
import { addShape, addText } from '../../domain/diagramOps';
import { EXTENSIONS } from '../extensions';
import type { DiagramCanvasProps } from './DiagramCanvas';

/** Vùng vẽ thật kiểm riêng; ở đây giữ lại props để xem khung truyền gì. */
const canvas = vi.hoisted(() => ({ props: null as unknown, blurred: vi.fn() }));
vi.mock('./DiagramCanvas', () => ({
  default: (props: DiagramCanvasProps) => {
    canvas.props = props;
    props.centerRef.current = () => ({ x: 300, y: 150 });
    return (
      <div data-testid="canvas">
        <input aria-label="Ô gõ" onBlur={canvas.blurred} />
        {/* Như điểm kéo của hình: chặn nổi bọt của pointerdown. */}
        <button type="button" onPointerDown={(event) => event.stopPropagation()}>
          Điểm kéo
        </button>
        {/* Bảng nổi, hộp màu nằm ngoài khung trên trang nhưng là con của khung trong React. */}
        {createPortal(<button type="button">Ngoài trang</button>, document.body)}
      </div>
    );
  },
}));
const props = () => canvas.props as DiagramCanvasProps;

let editor: Editor;
function Host({ data }: { data: Diagram }) {
  const made = useEditor({ extensions: EXTENSIONS, content: { type: 'doc', content: [{ type: 'diagram', attrs: { data } }] } });
  editor = made;
  return <EditorContent editor={made} />;
}
function MixedHost({ content }: { content: unknown[] }) {
  const made = useEditor({ extensions: EXTENSIONS, content: { type: 'doc', content } as never });
  editor = made;
  return <EditorContent editor={made} />;
}
const show = async (data: Diagram = emptyDiagram()) => {
  render(<Host data={data} />);
  await screen.findByTestId('canvas');
};
const stored = () => editor.getJSON().content!.find((node) => node.type === 'diagram')?.attrs!.data as Diagram | undefined;
const button = (name: string) => screen.getByRole('button', { name });
const edit = () => userEvent.click(button('Sửa biểu đồ'));
const drawn = (count: number) => {
  let data = emptyDiagram();
  for (let i = 0; i < count; i++) data = addShape(data, 'square', { x: i, y: i })!.diagram;
  return data;
};

beforeEach(() => {
  canvas.props = null;
});

describe('khung biểu đồ', () => {
  it('mở ở trạng thái xem; bấm vào khung thì sửa', async () => {
    await show();
    expect(props().editing).toBe(false);
    expect(screen.queryByRole('button', { name: 'Hình thoi' })).not.toBeInTheDocument();
    fireEvent.pointerDown(screen.getByTestId('canvas'));
    await waitFor(() => expect(props().editing).toBe(true));
    expect(button('Hình thoi')).toBeInTheDocument();
  });

  it('khung vừa chèn mở ngay ở trạng thái sửa', async () => {
    await show();
    act(() => {
      editor.commands.focus('end');
      editor.commands.insertDiagram();
    });
    await waitFor(() => expect(screen.getAllByRole('button', { name: 'Hình thoi' })).toHaveLength(1));
  });

  it('thêm hình ở giữa phần đang thấy và chọn hình đó', async () => {
    await show();
    await edit();
    for (const name of ['Hình vuông', 'Hình chữ nhật', 'Hình tam giác', 'Hình thoi', 'Hình tròn', 'Hình oval']) await userEvent.click(button(name));
    expect(stored()!.shapes.map((s) => s.kind)).toEqual(['square', 'rectangle', 'triangle', 'diamond', 'circle', 'ellipse']);
    // Sáu hình cùng chỗ: mỗi hình sau lệch thêm 20 để không che khít hình trước.
    expect(stored()!.shapes[0]).toMatchObject({ x: 250, y: 100 });
    expect(stored()!.shapes[5]).toMatchObject({ x: 320, y: 205 });
    await waitFor(() => expect(props().selected).toBe(stored()!.shapes[5].id));
  });

  it('đủ 100 hình thì nút thêm hình bị khóa và nói lý do', async () => {
    await show(drawn(100));
    await edit();
    expect(button('Hình thoi')).toBeDisabled();
    await userEvent.hover(button('Hình thoi').parentElement!);
    expect(await screen.findByRole('tooltip')).toHaveTextContent('Đã đủ 100 hình');
  });

  it('công cụ đường thẳng bật tắt; vẽ xong thì tắt', async () => {
    await show();
    await edit();
    await userEvent.click(button('Vẽ đường thẳng'));
    expect([props().tool, button('Vẽ đường thẳng').getAttribute('aria-pressed')]).toEqual(['line', 'true']);
    act(() => props().onToolDone());
    await waitFor(() => expect(props().tool).toBe('select'));
  });

  it('Vừa khung báo cho vùng vẽ', async () => {
    await show();
    await edit();
    const before = props().fitSignal;
    await userEvent.click(button('Vừa khung'));
    expect(props().fitSignal).toBe(before + 1);
  });

  it('đổi chiều cao bằng kéo mép dưới hoặc phím mũi tên, mỗi lần một bước hoàn tác', async () => {
    await show();
    await edit();
    const handle = screen.getByRole('separator', { name: 'Đổi chiều cao khung' });
    fireEvent.pointerDown(handle, { button: 0, clientY: 100, pointerId: 1 });
    fireEvent.pointerMove(handle, { clientY: 160, pointerId: 1 });
    expect(stored()!.height).toBe(360);
    fireEvent.pointerUp(handle, { clientY: 160, pointerId: 1 });
    expect(stored()!.height).toBe(420);
    // Trình soạn dựng lại khung sau khi ghi.
    await waitFor(() => expect(handle).toHaveAttribute('aria-valuenow', '420'));
    fireEvent.keyDown(handle, { key: 'ArrowUp' });
    expect(stored()!.height).toBe(400);
    act(() => void editor.commands.undo());
    expect(stored()!.height).toBe(420);
  });

  it('đối tượng đang chọn biến mất thì không còn chọn gì', async () => {
    await show();
    await edit();
    await userEvent.click(button('Hình tròn'));
    await waitFor(() => expect(props().selected).not.toBeNull());
    act(() => void editor.commands.undo());
    await waitFor(() => expect(props().selected).toBeNull());
  });

  describe('textbox', () => {
    it('nút Textbox chỉ có khi sửa; bấm thì thêm ô ở giữa vùng nhìn, chọn ô đó và quay về công cụ chọn', async () => {
      await show();
      expect(screen.queryByRole('button', { name: 'Textbox' })).not.toBeInTheDocument();
      await edit();
      await userEvent.click(button('Vẽ đường thẳng'));
      await userEvent.click(button('Textbox'));
      const box = stored()!.texts![0];
      expect(box).toMatchObject({ x: 220, y: 130, w: 160, text: '' });
      expect(props().selected).toBe(box.id);
      expect(props().tool).toBe('select');
    });

    it('ô thứ hai không đè khít lên ô đầu; đủ 100 ô thì khóa nút kèm lý do', async () => {
      await show();
      await edit();
      await userEvent.click(button('Textbox'));
      await userEvent.click(button('Textbox'));
      const [a, b] = stored()!.texts!;
      expect([b.x - a.x, b.y - a.y]).toEqual([20, 20]);
      let data = emptyDiagram();
      for (let i = 0; i < 100; i++) data = addText(data, { x: i * 30, y: 0 })!.diagram;
      cleanup();
      await show(data);
      await edit();
      expect(button('Textbox')).toBeDisabled();
    });

    it('ô đang chọn: Ctrl+D nhân bản và chọn bản mới, Delete xóa ô đang chọn', async () => {
      await show();
      await edit();
      await userEvent.click(button('Textbox'));
      const id = stored()!.texts![0].id;
      expect(props().selected).toBe(id);
      await userEvent.keyboard('{Control>}d{/Control}');
      expect(stored()!.texts).toHaveLength(2);
      // Bản nhân bản đang được chọn nên Delete xóa bản đó, ô gốc còn nguyên.
      await userEvent.keyboard('{Delete}');
      expect(stored()!.texts!.map((t) => t.id)).toEqual([id]);
    });
  });

  describe('zoom trong khung', () => {
    it('ba nút Thu nhỏ, Về 100%, Phóng to có cả khi xem và khi sửa; mỗi lần bấm gửi một tín hiệu mới', async () => {
      await show();
      for (const name of ['Thu nhỏ', 'Về 100%', 'Phóng to']) expect(button(name)).toBeInTheDocument();
      await userEvent.click(button('Phóng to'));
      expect(props().zoom).toEqual({ op: 'in', n: 1 });
      await userEvent.click(button('Phóng to'));
      expect(props().zoom).toEqual({ op: 'in', n: 2 });
      await userEvent.click(button('Thu nhỏ'));
      expect(props().zoom).toEqual({ op: 'out', n: 3 });
      act(() => props().onZoom!(1.25));
      await userEvent.click(button('Về 100%'));
      expect(props().zoom).toEqual({ op: 'reset', n: 4 });
      await edit();
      expect(button('Phóng to')).toBeInTheDocument();
    });

    it('khóa theo mức zoom báo từ vùng vẽ: Phóng to ở 2, Thu nhỏ ở 0,25, Về 100% ở 1', async () => {
      await show();
      expect(button('Về 100%')).toBeDisabled();
      act(() => props().onZoom!(2));
      expect(button('Phóng to')).toBeDisabled();
      expect(button('Thu nhỏ')).toBeEnabled();
      expect(button('Về 100%')).toBeEnabled();
      act(() => props().onZoom!(0.25));
      expect(button('Thu nhỏ')).toBeDisabled();
      expect(button('Phóng to')).toBeEnabled();
    });

    it('zoom không ghi vào dữ liệu note', async () => {
      await show();
      const before = JSON.stringify(editor.getJSON());
      await userEvent.click(button('Phóng to'));
      expect(JSON.stringify(editor.getJSON())).toBe(before);
    });
  });

  describe('viền và nền khung', () => {
    const frame = () => screen.getByRole('group', { name: 'Biểu đồ' });

    it('viền là đường kẻ mờ nét đứt, mặc định không có nền, cả khi xem và khi sửa', async () => {
      await show();
      expect(frame().className).toContain('border-dashed');
      expect(frame().style.getPropertyValue('--frame-bg')).toBe('');
      await edit();
      expect(frame().className).toContain('border-dashed');
    });

    it('nút Màu nền khung chỉ có khi sửa; chọn màu thì ghi nền, Không màu thì xóa; mỗi lần một bước hoàn tác', async () => {
      await show();
      expect(screen.queryByRole('button', { name: 'Màu nền khung' })).not.toBeInTheDocument();
      await edit();
      await userEvent.click(button('Màu nền khung'));
      await userEvent.click(screen.getByRole('radio', { name: 'Vàng' }));
      expect(stored()!.bg).toBe('yellow');
      expect(frame().style.getPropertyValue('--frame-bg')).toContain('--color-mind-yellow-border');
      await userEvent.click(screen.getByRole('radio', { name: 'Không màu' }));
      expect('bg' in stored()!).toBe(false);
      expect(frame().style.getPropertyValue('--frame-bg')).toBe('');
      act(() => void editor.commands.undo());
      expect(stored()!.bg).toBe('yellow');
    });

    it('biểu đồ đã có nền thì hiện nền ngay khi xem', async () => {
      await show({ ...emptyDiagram(), bg: 'green' });
      expect(frame().style.getPropertyValue('--frame-bg')).toContain('--color-mind-green-border');
    });
  });

  describe('di chuyển khung trong note', () => {
    const up = () => button('Di chuyển lên');
    const down = () => button('Di chuyển xuống');
    const order = () => editor.getJSON().content!.map((node) => (node.type === 'diagram' ? 'D' : ((node.content?.[0] as { text?: string } | undefined)?.text ?? '')));
    /** Ba đoạn a, b, c, biểu đồ chen vào vị trí `at`, rồi dòng trống cuối như trình soạn luôn giữ. */
    const showMixed = async (at: number) => {
      const paragraph = (text: string) => ({ type: 'paragraph', content: [{ type: 'text', text }] });
      const blocks: unknown[] = [paragraph('a'), paragraph('b'), paragraph('c')];
      blocks.splice(at, 0, { type: 'diagram', attrs: { data: emptyDiagram() } });
      render(<MixedHost content={[...blocks, { type: 'paragraph' }]} />);
      await screen.findByTestId('canvas');
    };

    it('hai nút Lên, Xuống nằm liền trước Sửa biểu đồ khi xem, và còn khi đang sửa; không còn nút kéo', async () => {
      await showMixed(1);
      const names = () => screen.getAllByRole('button').map((b) => b.getAttribute('aria-label'));
      expect(names().slice(names().indexOf('Di chuyển lên'))).toEqual(expect.arrayContaining(['Di chuyển lên', 'Di chuyển xuống', 'Sửa biểu đồ']));
      const at = names().indexOf('Di chuyển lên');
      expect(names().slice(at, at + 3)).toEqual(['Di chuyển lên', 'Di chuyển xuống', 'Sửa biểu đồ']);
      expect(screen.queryByRole('button', { name: 'Di chuyển biểu đồ' })).not.toBeInTheDocument();
      await edit();
      expect(up()).toBeInTheDocument();
      expect(down()).toBeInTheDocument();
    });

    it('Lên và Xuống dời đúng một dòng, mỗi lần một bước hoàn tác', async () => {
      await showMixed(1);
      expect(order()).toEqual(['a', 'D', 'b', 'c', '']);
      await userEvent.click(down());
      expect(order()).toEqual(['a', 'b', 'D', 'c', '']);
      await userEvent.click(up());
      await userEvent.click(up());
      expect(order()).toEqual(['D', 'a', 'b', 'c', '']);
      act(() => void editor.commands.undo());
      expect(order()).toEqual(['a', 'D', 'b', 'c', '']);
    });

    it('Lên khóa ở đầu note; Xuống khóa khi chỉ còn dòng trống cuối, nên không sinh thêm dòng trống', async () => {
      await showMixed(0);
      expect(up()).toBeDisabled();
      expect(down()).toBeEnabled();
      await userEvent.click(down());
      await userEvent.click(down());
      await userEvent.click(down());
      expect(order()).toEqual(['a', 'b', 'c', 'D', '']);
      expect(down()).toBeDisabled();
      expect(up()).toBeEnabled();
    });

    it('Alt+↓ liên tiếp: khung vẫn đang sửa và nút còn focus sau mỗi lần dời', async () => {
      await showMixed(0);
      await edit();
      up().focus();
      down().focus();
      await userEvent.keyboard('{Alt>}{ArrowDown}{/Alt}');
      expect(order()).toEqual(['a', 'D', 'b', 'c', '']);
      expect(screen.getByRole('button', { name: 'Màu nền khung' })).toBeInTheDocument();
      expect(document.activeElement).toBe(down());
      await userEvent.keyboard('{Alt>}{ArrowDown}{/Alt}');
      expect(order()).toEqual(['a', 'b', 'D', 'c', '']);
      expect(screen.getByRole('button', { name: 'Màu nền khung' })).toBeInTheDocument();
      expect(document.activeElement).toBe(down());
    });

    it('dời tới đầu hoặc cuối thì focus chuyển sang nút còn dùng được; Alt+↑ ở đầu không làm gì', async () => {
      await showMixed(1);
      up().focus();
      await userEvent.keyboard('{Alt>}{ArrowUp}{/Alt}');
      expect(order()).toEqual(['D', 'a', 'b', 'c', '']);
      expect(document.activeElement).toBe(down());
      await userEvent.keyboard('{Alt>}{ArrowUp}{/Alt}');
      expect(order()).toEqual(['D', 'a', 'b', 'c', '']);
    });

    it('đang toàn màn hình biểu đồ thì khóa Lên, Xuống', async () => {
      await showMixed(1);
      await edit();
      await userEvent.click(button('Toàn màn hình biểu đồ'));
      expect(up()).toBeDisabled();
      expect(down()).toBeDisabled();
    });
  });

  describe('phím', () => {
    const frame = () => screen.getByRole('group', { name: 'Biểu đồ' });
    const press = (key: string, init: object = {}, target: Element = frame()) => {
      const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...init });
      act(() => void target.dispatchEvent(event));
      return event;
    };
    const withShape = async () => {
      await show();
      await edit();
      await userEvent.click(button('Hình tròn'));
      await waitFor(() => expect(props().selected).not.toBeNull());
    };

    it('Delete, Backspace xóa đối tượng đang chọn; không chọn gì thì không xóa gì', async () => {
      await withShape();
      expect(press('Delete').defaultPrevented).toBe(true);
      expect(stored()!.shapes).toHaveLength(0);
      press('Backspace');
      expect(stored()).toBeDefined();

      await userEvent.click(button('Hình tròn'));
      await waitFor(() => expect(props().selected).not.toBeNull());
      press('Backspace');
      expect(stored()!.shapes).toHaveLength(0);
    });

    it('Ctrl+Z, Ctrl+Y, Ctrl+Shift+Z là hoàn tác, làm lại của trình soạn', async () => {
      await withShape();
      expect(press('z', { ctrlKey: true }).defaultPrevented).toBe(true);
      expect(stored()!.shapes).toHaveLength(0);
      press('y', { ctrlKey: true });
      expect(stored()!.shapes).toHaveLength(1);
      press('z', { metaKey: true });
      press('Z', { ctrlKey: true, shiftKey: true });
      expect(stored()!.shapes).toHaveLength(1);
    });

    it('Ctrl+D nhân bản và chọn bản mới; không chọn gì thì chỉ chặn phím của trình duyệt', async () => {
      await withShape();
      expect(press('d', { ctrlKey: true }).defaultPrevented).toBe(true);
      expect(stored()!.shapes).toHaveLength(2);
      await waitFor(() => expect(props().selected).toBe(stored()!.shapes[1].id));
      act(() => props().onSelect(null));
      await waitFor(() => expect(props().selected).toBeNull());
      expect(press('d', { ctrlKey: true }).defaultPrevented).toBe(true);
      expect(stored()!.shapes).toHaveLength(2);
    });

    it('phím gõ trong ô chữ là của ô chữ', async () => {
      await withShape();
      press('Delete', {}, screen.getByLabelText('Ô gõ'));
      press('z', { ctrlKey: true }, screen.getByLabelText('Ô gõ'));
      expect(stored()!.shapes).toHaveLength(1);
    });

    it('Esc lui từng nấc rồi thoát sửa, luôn chặn mặc định để note không thoát toàn màn hình', async () => {
      await withShape();
      await userEvent.click(button('Vẽ đường thẳng'));
      act(() => props().onResizing(true));
      await waitFor(() => expect(props().resizing).toBe(true));

      expect(press('Escape').defaultPrevented).toBe(true);
      await waitFor(() => expect(props().resizing).toBe(false));
      expect(props().tool).toBe('line');
      press('Escape');
      await waitFor(() => expect(props().tool).toBe('select'));
      expect(props().selected).not.toBeNull();
      press('Escape');
      await waitFor(() => expect(props().selected).toBeNull());
      expect(props().editing).toBe(true);
      expect(press('Escape').defaultPrevented).toBe(true);
      await waitFor(() => expect(props().editing).toBe(false));
      // Đã thoát sửa: Esc không còn của khung.
      expect(press('Escape').defaultPrevented).toBe(false);
    });

    it('Ctrl+S từ trong khung vẫn tới cửa sổ để lưu note', async () => {
      await withShape();
      const onWindow = vi.fn();
      window.addEventListener('keydown', onWindow);
      press('s', { ctrlKey: true });
      window.removeEventListener('keydown', onWindow);
      expect(onWindow).toHaveBeenCalledTimes(1);
    });

    it('bấm ra ngoài thì thoát sửa; bấm trong khung hay trong bảng nổi thì không', async () => {
      await withShape();
      fireEvent.pointerDown(screen.getByTestId('canvas'));
      fireEvent.pointerDown(screen.getByRole('button', { name: 'Ngoài trang' }));
      await new Promise((resolve) => setTimeout(resolve, 20));
      expect(props().editing).toBe(true);
      fireEvent.pointerDown(document.body);
      await waitFor(() => expect(props().editing).toBe(false));
    });

    it('bật sửa bằng nút rồi bấm ra ngoài lần đầu là thoát ngay', async () => {
      await show();
      await edit();
      fireEvent.pointerDown(document.body);
      await waitFor(() => expect(props().editing).toBe(false));
    });

    it('sau khi kéo điểm (chặn nổi bọt) bấm ra ngoài lần đầu vẫn thoát', async () => {
      await show();
      await edit();
      fireEvent.pointerDown(button('Điểm kéo'));
      await new Promise((resolve) => setTimeout(resolve, 20));
      expect(props().editing).toBe(true);
      fireEvent.pointerDown(document.body);
      await waitFor(() => expect(props().editing).toBe(false));
    });

    it('đang gõ chữ trong hình mà bấm ra ngoài thì ô chữ rời nét trước (để ghi), rồi mới thoát', async () => {
      await show();
      await edit();
      screen.getByLabelText('Ô gõ').focus();
      canvas.blurred.mockClear();
      fireEvent.pointerDown(document.body);
      await waitFor(() => expect(props().editing).toBe(false));
      expect(canvas.blurred).toHaveBeenCalledTimes(1);
    });

    it('sửa khi toàn màn hình không ghi chiều cao của màn hình vào biểu đồ', async () => {
      await show();
      await edit();
      await userEvent.click(button('Toàn màn hình biểu đồ'));
      expect(props().data.height).toBe(360);
      expect(props().viewHeight).toBeGreaterThan(0);
      act(() => props().onChange({ ...props().data }));
      expect(stored()!.height).toBe(360);
    });

    it('toàn màn hình: bật tắt bằng nút, Esc thoát toàn màn hình trước khi thoát sửa', async () => {
      await show();
      await edit();
      expect(frame()).toHaveAttribute('data-fullscreen', 'false');
      await userEvent.click(button('Toàn màn hình biểu đồ'));
      expect(frame()).toHaveAttribute('data-fullscreen', 'true');
      expect(button('Thoát toàn màn hình biểu đồ')).toHaveAttribute('aria-pressed', 'true');
      expect(screen.queryByRole('separator')).not.toBeInTheDocument();
      press('Escape');
      await waitFor(() => expect(frame()).toHaveAttribute('data-fullscreen', 'false'));
      expect(props().editing).toBe(true);
    });
  });
});
