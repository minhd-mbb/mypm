import type { Diagram } from '../../domain/diagram';

export interface View {
  x: number;
  y: number;
  zoom: number;
}

/** Nút zoom đi từng bước `step` lần, trong khoảng `min`–`max` (tự vừa khung được phép nhỏ hơn `min`). */
export const ZOOM = { min: 0.25, max: 2, step: 1.25 } as const;

const MARGIN = 16;
/** Ô chữ cao theo chữ nên chưa biết khi tính góc nhìn: lấy một dòng làm mức ước lượng. */
const TEXT_HEIGHT = 32;

/** Góc nhìn khi xem: nội dung nằm trọn trong khung thì giữ nguyên gốc, tràn thì thu lại cho vừa và căn giữa. */
export function viewFor({ shapes, lines, texts = [] }: Diagram, width: number, height: number): View {
  const xs = [...shapes.flatMap((s) => [s.x, s.x + s.w]), ...lines.flatMap((l) => [l.x1, l.x2]), ...texts.flatMap((t) => [t.x, t.x + t.w])];
  const ys = [...shapes.flatMap((s) => [s.y, s.y + s.h]), ...lines.flatMap((l) => [l.y1, l.y2]), ...texts.flatMap((t) => [t.y, t.y + TEXT_HEIGHT])];
  const [left, right, top, bottom] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  if (!xs.length || (left >= 0 && top >= 0 && right <= width && bottom <= height)) return { x: 0, y: 0, zoom: 1 };
  const [w, h] = [Math.max(right - left, 1), Math.max(bottom - top, 1)];
  const zoom = Math.min(1, (width - MARGIN * 2) / w, (height - MARGIN * 2) / h);
  return { x: (width - w * zoom) / 2 - left * zoom, y: (height - h * zoom) / 2 - top * zoom, zoom };
}
