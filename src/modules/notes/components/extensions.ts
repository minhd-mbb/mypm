/** Bộ định dạng của trình soạn. Thêm định dạng ở đây thì thêm cả vào `domain/content.ts`. */
import type { Attributes, Extensions } from '@tiptap/core';
import { TaskItem, TaskList } from '@tiptap/extension-list';
import { TableCell, TableHeader, TableKit } from '@tiptap/extension-table';
import StarterKit from '@tiptap/starter-kit';
import { isSafeHref } from '../domain/content';
import { DiagramDocument, DiagramNode } from './diagram/diagramNode';

/** Notes không có căn lề: bỏ thuộc tính `align` của ô bảng, kể cả khi dán từ Word, Excel. */
const withoutAlign = (attributes: Attributes = {}): Attributes =>
  Object.fromEntries(Object.entries(attributes).filter(([name]) => name !== 'align'));

export const EXTENSIONS: Extensions = [
  DiagramDocument,
  DiagramNode,
  StarterKit.configure({
    document: false,
    heading: { levels: [1, 2, 3] },
    link: { openOnClick: false, defaultProtocol: 'https', isAllowedUri: (url) => isSafeHref(url) },
  }),
  TableKit.configure({ table: { resizable: true }, tableCell: false, tableHeader: false }),
  TableCell.extend({
    addAttributes() {
      return withoutAlign(this.parent?.());
    },
  }),
  TableHeader.extend({
    addAttributes() {
      return withoutAlign(this.parent?.());
    },
  }),
  TaskList,
  TaskItem.configure({ nested: true }),
];
