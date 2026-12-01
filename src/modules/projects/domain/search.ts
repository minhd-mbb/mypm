/** Tìm mục theo tên, không phân biệt hoa thường và dấu tiếng Việt. */
import type { Tree } from './tree';
import type { Computed } from './types';

const plain = (text: string): string =>
  text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    // `đ` không tách thành chữ và dấu.
    .replace(/đ/g, 'd');

/** Các mục trong `ids` có tên chứa `query`, giữ thứ tự của `ids`. */
export function searchNodes(tree: Tree, ids: readonly string[], query: string, limit = 10): Computed[] {
  const wanted = plain(query.trim());
  const result: Computed[] = [];
  if (!wanted) return result;
  for (const id of ids) {
    if (result.length === limit) break;
    if (plain(tree.byId[id].name).includes(wanted)) result.push(tree.byId[id]);
  }
  return result;
}
