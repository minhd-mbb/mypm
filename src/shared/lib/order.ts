/** Đổi thứ tự trong một danh sách mã, không phụ thuộc module nào. */

/**
 * Danh sách đầy đủ sau khi đặt `id` trước `beforeId`; `beforeId` là `null` thì ngay sau mục đang thấy cuối cùng.
 * `visible` là các mục đang hiện (còn lại bị lọc ẩn) theo thứ tự của `full`.
 */
export function placeAmong(
  full: readonly string[],
  visible: readonly string[],
  id: string,
  beforeId: string | null,
): string[] {
  const rest = full.filter((other) => other !== id);
  if (beforeId === id) return [...full];
  let at: number;
  if (beforeId !== null) {
    at = rest.indexOf(beforeId);
    if (at < 0) return [...full];
  } else {
    const last = visible.filter((other) => other !== id).at(-1);
    at = last === undefined ? rest.length : rest.indexOf(last) + 1;
  }
  return [...rest.slice(0, at), id, ...rest.slice(at)];
}

/** Mã của mục đứng ngay sau chỗ thả, hoặc `null` khi thả sau tất cả. `centers`: các mục cùng cha (trừ mục đang kéo). */
export function dropSlot(centers: readonly { id: string; y: number }[], pointerY: number): string | null {
  return centers.find((entry) => entry.y > pointerY)?.id ?? null;
}

/**
 * Thả node trên Mindmap không trúng cha nào: node còn nằm trong cột của mình (lệch ngang dưới nửa bề rộng) thì
 * vị trí dọc quyết định chỗ đứng như `dropSlot`; lệch ra ngoài thì `undefined`, không đổi thứ tự.
 */
export function columnDrop(
  centers: readonly { id: string; y: number }[],
  draggedY: number,
  offsetX: number,
  columnWidth: number,
): string | null | undefined {
  return Math.abs(offsetX) < columnWidth / 2 ? dropSlot(centers, draggedY) : undefined;
}

export const sameList = (a: readonly string[], b: readonly string[]): boolean =>
  a.length === b.length && a.every((id, i) => id === b[i]);
