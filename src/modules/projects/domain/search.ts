/** Tìm mục theo tên, không phân biệt hoa thường và dấu tiếng Việt. */
import { plainText } from '../../../shared/lib/text';
import type { Tree } from './tree';
import type { Computed } from './types';

/** Các mục trong `ids` có tên chứa `query`, giữ thứ tự của `ids`. */
export function searchNodes(tree: Tree, ids: readonly string[], query: string, limit = 10): Computed[] {
  const wanted = plainText(query.trim());
  const result: Computed[] = [];
  if (!wanted) return result;
  for (const id of ids) {
    if (result.length === limit) break;
    if (plainText(tree.byId[id].name).includes(wanted)) result.push(tree.byId[id]);
  }
  return result;
}
