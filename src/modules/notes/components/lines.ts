import type { Node } from '@tiptap/pm/model';

/** Hàng bảng được đánh số tại đoạn chữ đầu tiên trong hàng. */
function firstText(row: Node, at: number): number {
  let start = at;
  let found = false;
  row.descendants((node, pos) => {
    if (!found && node.isTextblock) {
      found = true;
      start = at + 1 + pos + 1;
    }
    return !found;
  });
  return start;
}

/**
 * Vị trí bắt đầu của từng dòng người dùng gõ: đoạn, tiêu đề, mục danh sách, chỗ xuống dòng mềm, dòng khối mã, đường
 * kẻ, khối biểu đồ, hàng bảng. Đoạn dài tự xuống dòng vẫn là một dòng.
 */
export function lineStarts(doc: Node): number[] {
  const starts: number[] = [];
  doc.descendants((node, pos) => {
    if (node.type.name === 'tableRow') {
      starts.push(firstText(node, pos));
      return false;
    }
    if (node.type.name === 'horizontalRule' || node.type.name === 'diagram') {
      starts.push(pos);
      return false;
    }
    if (!node.isTextblock) return true;
    starts.push(pos + 1);
    node.forEach((child, offset) => {
      const at = pos + 1 + offset;
      if (child.type.name === 'hardBreak') starts.push(at + 1);
      else if (node.type.spec.code && child.text) {
        for (let i = child.text.indexOf('\n'); i >= 0; i = child.text.indexOf('\n', i + 1)) starts.push(at + i + 1);
      }
    });
    return false;
  });
  return starts;
}
