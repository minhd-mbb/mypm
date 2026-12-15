import { Editor, type Content } from '@tiptap/core';
import { afterEach, describe, expect, it } from 'vitest';
import { cleanDoc, parseDoc, type RichDoc } from '../../domain/content';
import { emptyDiagram, type Diagram } from '../../domain/diagram';
import { addShape } from '../../domain/diagramOps';
import { EXTENSIONS } from '../extensions';
import { writeDiagram } from './diagramNode';

// Hủy editor sau mỗi test: timer của ProseMirror chạy sau khi jsdom đã dỡ thì vitest báo lỗi "document is not defined".
const made: Editor[] = [];
const editorWith = (content: Content) => {
  const editor = new Editor({ extensions: EXTENSIONS, content });
  made.push(editor);
  return editor;
};
afterEach(() => made.splice(0).forEach((editor) => editor.destroy()));
const outline = (editor: Editor) => editor.getJSON().content!.map((node) => node.type);
const dataOf = (editor: Editor) => editor.getJSON().content!.find((node) => node.type === 'diagram')!.attrs!.data as Diagram;
const drawn = () => addShape(emptyDiagram(), 'rectangle', { x: 100, y: 100 })!.diagram;
const withDiagram = (data: Diagram = drawn()) => editorWith({ type: 'doc', content: [{ type: 'diagram', attrs: { data } }, { type: 'paragraph' }] });
const diagramPos = (editor: Editor) => {
  let found = -1;
  editor.state.doc.forEach((node, offset) => {
    if (node.type.name === 'diagram') found = offset;
  });
  return found;
};

describe('khối biểu đồ trong trình soạn', () => {
  it('chèn vào dòng trống thì thay dòng đó; dòng có chữ thì chèn sau; nội dung được nhận', () => {
    const empty = editorWith('<p></p>');
    empty.commands.insertDiagram();
    expect(outline(empty)).toEqual(['diagram', 'paragraph']);
    expect(dataOf(empty)).toEqual(emptyDiagram());
    expect(parseDoc(cleanDoc(empty.getJSON() as RichDoc))).not.toBeNull();

    const text = editorWith('<p>mot</p><p>hai</p>');
    text.commands.setTextSelection(2);
    text.commands.insertDiagram();
    expect(outline(text)).toEqual(['paragraph', 'diagram', 'paragraph']);
  });

  it.each([
    ['bảng', '<table><tbody><tr><td><p>x</p></td></tr></tbody></table>', 'table'],
    ['danh sách', '<ul><li><p>x</p></li></ul>', 'bulletList'],
  ])('con trỏ trong %s thì chèn sau khối ngoài cùng', (_, html, outer) => {
    const editor = editorWith(html);
    editor.commands.setTextSelection(5);
    editor.commands.insertDiagram();
    expect(outline(editor).slice(0, 2)).toEqual([outer, 'diagram']);
    expect(parseDoc(cleanDoc(editor.getJSON() as RichDoc))).not.toBeNull();
  });

  it('chép ra HTML rồi dán lại giữ nguyên dữ liệu; dữ liệu sai thì không tạo khối', () => {
    const editor = withDiagram();
    const copy = editorWith(editor.getHTML());
    expect(dataOf(copy)).toEqual(dataOf(editor));

    for (const bad of ['{', '{"height":1}', '']) {
      expect(outline(editorWith(`<div data-diagram='${bad}'></div><p>x</p>`))).toEqual(['paragraph']);
    }
  });

  it('mỗi lần ghi là một bước hoàn tác riêng', () => {
    const editor = withDiagram();
    const first = dataOf(editor);
    const second = addShape(first, 'circle', { x: 0, y: 0 })!.diagram;
    const third = addShape(second, 'square', { x: 0, y: 0 })!.diagram;
    writeDiagram(editor, diagramPos(editor), second);
    writeDiagram(editor, diagramPos(editor), third);
    editor.commands.undo();
    expect(dataOf(editor)).toEqual(second);
    editor.commands.undo();
    expect(dataOf(editor)).toEqual(first);
    editor.commands.redo();
    expect(dataOf(editor)).toEqual(second);
  });
});
