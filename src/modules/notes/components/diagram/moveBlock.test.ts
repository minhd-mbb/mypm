import { Editor } from '@tiptap/core';
import { undo } from '@tiptap/pm/history';
import { afterEach, describe, expect, it } from 'vitest';
import { emptyDiagram } from '../../domain/diagram';
import { EXTENSIONS } from '../extensions';
import { canMove, moveTopLevel, topLevelIndex } from './moveBlock';

/** Editor nào cũng phải hủy sau test: timer của ProseMirror chạy tiếp sau khi jsdom đã dỡ thì vitest báo lỗi "document is not defined". */
const made: Editor[] = [];
const create = (options: ConstructorParameters<typeof Editor>[0]) => {
  const editor = new Editor(options);
  made.push(editor);
  return editor;
};
afterEach(() => made.splice(0).forEach((editor) => editor.destroy()));

/** Ba đoạn: "a", "b", "c" và một biểu đồ ở giữa b và c. */
const make = () =>
  create({
    extensions: EXTENSIONS,
    content: {
      type: 'doc',
      content: [
        { type: 'paragraph', content: [{ type: 'text', text: 'a' }] },
        { type: 'paragraph', content: [{ type: 'text', text: 'b' }] },
        { type: 'diagram', attrs: { data: emptyDiagram() } },
        { type: 'paragraph', content: [{ type: 'text', text: 'c' }] },
      ],
    },
  });
const order = (editor: Editor) => editor.getJSON().content!.map((node) => (node.type === 'diagram' ? 'D' : ((node.content?.[0] as { text?: string } | undefined)?.text ?? '')));
const posOf = (editor: Editor, index: number) => {
  let found = -1;
  editor.state.doc.forEach((_, offset, i) => {
    if (i === index) found = offset;
  });
  return found;
};

describe('canMove', () => {
  it('Lên khóa ở khối đầu; Xuống khóa khi sau khối chỉ còn dòng trống cuối', () => {
    const editor = make();
    expect([0, 1, 2, 3].map((i) => canMove(editor, i))).toEqual([
      { up: false, down: true },
      { up: true, down: true },
      { up: true, down: true },
      { up: true, down: false },
    ]);
  });

  it('khối cuối là chính nó (không có dòng trống) thì Xuống cũng khóa', () => {
    const editor = create({ extensions: EXTENSIONS, content: { type: 'doc', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'a' }] }, { type: 'diagram', attrs: { data: emptyDiagram() } }] } });
    expect(canMove(editor, 1)).toEqual({ up: true, down: false });
    expect(canMove(editor, 0)).toEqual({ up: false, down: true });
  });

  it('chỉ số ngoài khoảng thì khóa cả hai', () => {
    expect(canMove(make(), 9)).toEqual({ up: false, down: false });
  });
});

describe('topLevelIndex', () => {
  it('chỉ số khối ngoài cùng tại vị trí của nó', () => {
    const editor = make();
    expect([0, 1, 2, 3].map((i) => topLevelIndex(editor, posOf(editor, i)))).toEqual([0, 1, 2, 3]);
  });
});

describe('moveTopLevel', () => {
  it('đưa khối lên đầu, xuống cuối, và giữ chọn khối đã dời', () => {
    const up = make();
    expect(moveTopLevel(up, 2, 0)).toBe(true);
    expect(order(up)).toEqual(['D', 'a', 'b', 'c']);
    expect(up.state.selection.from).toBe(0);

    const down = make();
    expect(moveTopLevel(down, 2, 4)).toBe(true);
    // Sau khối cuối luôn còn một dòng trống để gõ tiếp.
    expect(order(down)).toEqual(['a', 'b', 'c', 'D', '']);
    expect(down.state.selection.$from.nodeAfter?.type.name).toBe('diagram');
  });

  it('dời đoạn thường cũng được (khe sau là chỉ số lớn hơn)', () => {
    const editor = make();
    moveTopLevel(editor, 0, 2);
    expect(order(editor)).toEqual(['b', 'a', 'D', 'c']);
  });

  it('thả về chỗ cũ (khe from hoặc from + 1) không đổi gì và trả false', () => {
    const editor = make();
    const before = editor.getJSON();
    expect([moveTopLevel(editor, 2, 2), moveTopLevel(editor, 2, 3)]).toEqual([false, false]);
    expect(editor.getJSON()).toEqual(before);
  });

  it('khối hoặc khe ngoài khoảng thì trả false', () => {
    const editor = make();
    expect([moveTopLevel(editor, -1, 0), moveTopLevel(editor, 4, 0), moveTopLevel(editor, 0, 5), moveTopLevel(editor, 0, -1)]).toEqual([false, false, false, false]);
  });

  it('một bước hoàn tác trả lại thứ tự cũ', () => {
    const editor = make();
    moveTopLevel(editor, 2, 0);
    undo(editor.state, editor.view.dispatch);
    expect(order(editor)).toEqual(['a', 'b', 'D', 'c']);
  });
});
