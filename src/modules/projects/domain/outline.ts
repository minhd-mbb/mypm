import type { Item } from './types';

/**
 * Số thứ tự (TT) của các dòng đang hiển thị: chỉ từ Epic trở xuống, cấp dưới nối số cha.
 * Tính theo bảng, không lưu vào dữ liệu. `rows` theo thứ tự hiển thị, cha đứng trước con.
 */
export function rowNumbers(rows: readonly Pick<Item, 'id' | 'type' | 'parentId'>[]): Record<string, string> {
  const numbers: Record<string, string> = {};
  const childCount: Record<string, number> = {};
  let top = 0;
  for (const { id, type, parentId } of rows) {
    if (type === 'space' || type === 'project') continue;
    const parent = parentId ? numbers[parentId] : undefined;
    if (parent === undefined) {
      numbers[id] = String(++top);
    } else {
      childCount[parentId!] = (childCount[parentId!] ?? 0) + 1;
      numbers[id] = `${parent}.${childCount[parentId!]}`;
    }
  }
  return numbers;
}

/** Dòng của một mục và mọi cấp dưới đang hiện ngay sau nó. */
export function rowGroup(
  rows: readonly { id: string; depth: number }[],
  id: string | null,
): { from: number; to: number } | null {
  const from = rows.findIndex((row) => row.id === id);
  if (from < 0) return null;
  let to = from;
  while (to + 1 < rows.length && rows[to + 1].depth > rows[from].depth) to++;
  return { from, to };
}

/**
 * Nhóm dòng của một nhánh được khoanh: dòng đó và mọi cấp dưới đang hiện (nhánh đóng thì một dòng).
 * Mục không có cấp dưới để hiện thì không khoanh được.
 */
export function branchRange(
  rows: readonly { id: string; depth: number; expandable: boolean }[],
  id: string | null,
): { from: number; to: number } | null {
  const group = rowGroup(rows, id);
  return group && rows[group.from].expandable ? group : null;
}
