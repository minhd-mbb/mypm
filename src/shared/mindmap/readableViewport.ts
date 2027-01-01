/** Mức thu nhỏ thấp nhất khi tự canh khung: nhỏ hơn nữa thì chữ trong nút không đọc được. */
export const MIN_READABLE_ZOOM = 0.85;

/** Khoảng trống tối thiểu quanh cây, px. */
const PADDING = 24;

interface Size {
  width: number;
  height: number;
}

/**
 * Khung nhìn lúc mở và khi cây đổi hẳn: vừa khung nếu chữ còn đọc được, không thì giữ mức đọc được và để người
 * dùng kéo xem phần dư. Cây tràn khung thì luôn thấy gốc (nút ở cột trái nhất).
 * Trả `null` khi cây lớn tới mức quanh gốc không thấy nút con nào: lúc đó xem toàn cảnh có ích hơn khung trống.
 */
export function readableViewport(
  nodes: readonly { position: { x: number; y: number } }[],
  box: Size,
  node: Size,
): { x: number; y: number; zoom: number } | null {
  const xs = nodes.map((n) => n.position.x);
  const ys = nodes.map((n) => n.position.y);
  const left = Math.min(...xs);
  const top = Math.min(...ys);
  const width = Math.max(...xs) + node.width - left;
  const height = Math.max(...ys) + node.height - top;
  const fit = Math.min((box.width - PADDING * 2) / width, (box.height - PADDING * 2) / height);
  const zoom = Math.min(1, Math.max(MIN_READABLE_ZOOM, fit));
  const root = nodes[xs.indexOf(left)];
  const wide = width * zoom > box.width - PADDING * 2;
  const tall = height * zoom > box.height - PADDING * 2;
  const x = wide ? PADDING - left * zoom : (box.width - width * zoom) / 2 - left * zoom;
  const y = tall ? box.height / 2 - (root.position.y + node.height / 2) * zoom : (box.height - height * zoom) / 2 - top * zoom;
  // Cấp ngay dưới gốc là cột kế bên.
  const next = Math.min(...xs.filter((value) => value > left));
  const childShown = nodes.some((n) => {
    const screenTop = n.position.y * zoom + y;
    return n.position.x === next && screenTop < box.height && screenTop + node.height * zoom > 0;
  });
  return !tall || childShown ? { x, y, zoom } : null;
}
