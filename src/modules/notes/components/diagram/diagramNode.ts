/**
 * Khối biểu đồ của trình soạn: một khối liền (atom) chỉ nằm ở cấp ngoài cùng, dữ liệu trong thuộc tính `data`.
 * Chép, cắt, dán đi qua HTML `div[data-diagram]` và cũng được kiểm bằng `parseDiagram`.
 */
import { Node, type Editor } from '@tiptap/core';
import { closeHistory } from '@tiptap/pm/history';
import { ReactNodeViewRenderer } from '@tiptap/react';
import { emptyDiagram, parseDiagram, type Diagram } from '../../domain/diagram';
import { DiagramBlock } from './DiagramBlock';
import { justInserted } from './justInserted';

declare module '@tiptap/core' {
  interface Commands<ReturnType> {
    diagram: {
      /** Chèn biểu đồ trống sau khối ngoài cùng đang đứng (dòng trống thì thay luôn). */
      insertDiagram: () => ReturnType;
    };
  }
}

/** Thay cho `Document` của StarterKit: biểu đồ không thuộc nhóm `block` nên không lọt vào bảng, danh sách. */
export const DiagramDocument = Node.create({ name: 'doc', topNode: true, content: '(block | diagram)+' });

/** Ghi dữ liệu mới của biểu đồ tại `pos`, thành một bước hoàn tác riêng. */
export function writeDiagram(editor: Editor, pos: number, data: Diagram): void {
  editor.view.dispatch(closeHistory(editor.state.tr).setNodeMarkup(pos, undefined, { data }));
}

export const DiagramNode = Node.create({
  name: 'diagram',
  group: 'diagram',
  atom: true,
  selectable: true,
  draggable: false,

  addAttributes() {
    return { data: { default: null, rendered: false } };
  },

  parseHTML() {
    return [
      {
        tag: 'div[data-diagram]',
        getAttrs: (element) => {
          try {
            const data = parseDiagram(JSON.parse(element.getAttribute('data-diagram') ?? ''));
            return data ? { data } : false;
          } catch {
            return false;
          }
        },
      },
    ];
  },

  renderHTML({ node }) {
    return ['div', { 'data-diagram': JSON.stringify(node.attrs.data) }];
  },

  addCommands() {
    return {
      insertDiagram:
        () =>
        ({ tr, dispatch }) => {
          const { $from, to } = tr.selection;
          const top = $from.depth > 0 ? $from.node(1) : null;
          const emptyLine = top?.type.name === 'paragraph' && top.childCount === 0;
          const data = emptyDiagram();
          const node = this.type.create({ data });
          if (dispatch) {
            justInserted.add(data);
            if (!top) tr.insert(to, node);
            else if (emptyLine) tr.replaceWith($from.before(1), $from.after(1), node);
            else tr.insert($from.after(1), node);
          }
          return true;
        },
    };
  },

  addNodeView() {
    // Mọi chuột, phím trong khung là của khung, trình soạn không xen vào.
    return ReactNodeViewRenderer(DiagramBlock, { stopEvent: () => true, ignoreMutation: () => true });
  },
});
