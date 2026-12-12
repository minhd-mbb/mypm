/** Kế hoạch chuyển động giữa hai lần dựng cây Mindmap: nút và đường nối ở thời điểm `t` (0 đến 1). */

/** Tốc độ 0,5x so với chuyển động 200ms của ứng dụng. */
export const MOTION_MS = 400;

interface Point {
  x: number;
  y: number;
}
export interface Placed {
  id: string;
  position: Point;
  style?: { opacity?: unknown; pointerEvents?: unknown };
  /** Kích thước React Flow đã đo. */
  measured?: { width?: number; height?: number };
}
interface Link {
  id: string;
  source: string;
  target: string;
}

const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const opacityOf = (n: Placed) => Number(n.style?.opacity ?? 1);
const byId = <T extends { id: string }>(list: T[]) => new Map(list.map((n) => [n.id, n]));

/** Tổ tiên gần nhất của `id` (theo đường nối) có mặt trong `present`. */
function anchor<T>(id: string, edges: Link[], present: Map<string, T>): T | undefined {
  const parents = new Map(edges.map((e) => [e.target, e.source]));
  for (let p = parents.get(id); p !== undefined; p = parents.get(p)) {
    const found = present.get(p);
    if (found) return found;
  }
  return undefined;
}

/** Chép kích thước đã đo sang nút mới: thiếu nó React Flow bỏ đường nối cho tới lần đo sau. */
export function keepMeasured<N extends Placed>(nodes: N[], current: N[]): N[] {
  const known = byId(current);
  return nodes.map((n) => {
    const measured = known.get(n.id)?.measured;
    return measured && !n.measured ? { ...n, measured } : n;
  });
}

export function planMotion<N extends Placed, E extends Link = Link>(prev: N[], next: N[], prevEdges: E[], nextEdges: E[]) {
  const before = byId(prev);
  const after = byId(next);
  // Node mới đi ra từ tổ tiên đang hiện; node đóng thu về tổ tiên còn lại.
  const staying = next.map((node) => {
    const old = before.get(node.id);
    const from = old?.position ?? anchor(node.id, nextEdges, before)?.position ?? node.position;
    return { node, from, to: node.position, fromOpacity: old ? opacityOf(old) : 0, toOpacity: 1, gone: false };
  });
  const going = prev
    .filter((node) => !after.has(node.id))
    .map((node) => ({
      node,
      from: node.position,
      to: anchor(node.id, prevEdges, after)?.position ?? node.position,
      fromOpacity: opacityOf(node),
      toOpacity: 0,
      gone: true,
    }));
  const tracks = [...going, ...staying];
  const linked = new Set(nextEdges.map((e) => e.id));
  const leaving = prevEdges.filter((e) => !linked.has(e.id) && !after.has(e.target));

  const at = (t: number): N[] =>
    tracks.map(({ node, from, to, fromOpacity, toOpacity, gone }) => ({
      ...node,
      position: { x: mix(from.x, to.x, t), y: mix(from.y, to.y, t) },
      style: { ...node.style, opacity: mix(fromOpacity, toOpacity, t), ...(gone && { pointerEvents: 'none' as const }) },
      ...(gone && { draggable: false, selectable: false }),
    }));

  return {
    moved: tracks.some((k) => k.gone || k.from.x !== k.to.x || k.from.y !== k.to.y || k.fromOpacity !== k.toOpacity),
    at,
    leaving,
  };
}
