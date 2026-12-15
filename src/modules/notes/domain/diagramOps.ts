/** Thao tác trên biểu đồ: trả bản mới, kết quả luôn nằm trong các trần. `null` là không làm được. */
import {
  FONT,
  fontSize,
  isSquared,
  LIMITS,
  type Anchor,
  type Diagram,
  type DiagramColor,
  type Formatted,
  type Line,
  type Link,
  type Point,
  type Shape,
  type ShapeKind,
  type TextBox,
  type XY,
} from './diagram';

const SIZE: Record<ShapeKind, [number, number]> = {
  square: [100, 100],
  rectangle: [160, 90],
  triangle: [120, 100],
  diamond: [140, 100],
  circle: [100, 100],
  ellipse: [160, 90],
};
const COPY_OFFSET = 20;
const MIN_LINE = 10;

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, Math.round(value)));
const coord = (value: number) => clamp(value, -LIMITS.coord, LIMITS.coord);
const side = (value: number) => clamp(value, LIMITS.minSide, LIMITS.maxSide);
const clean = (value: string) => value.replaceAll('\u0000', '').slice(0, LIMITS.text);
const newId = () => Math.random().toString(36).slice(2, 10);
const replace = <T extends { id: string }>(items: T[], id: string, change: (item: T) => T) =>
  items.map((item) => (item.id === id ? change(item) : item));

function withShape(d: Diagram, shape: Omit<Shape, 'id'>): { diagram: Diagram; id: string } | null {
  if (d.shapes.length >= LIMITS.shapes) return null;
  const id = newId();
  return { diagram: { ...d, shapes: [...d.shapes, { ...shape, id }] }, id };
}

export function addShape(d: Diagram, kind: ShapeKind, center: XY) {
  const [w, h] = SIZE[kind];
  return withShape(d, { kind, x: coord(center.x - w / 2), y: coord(center.y - h / 2), w, h, stroke: null, fill: null, text: '' });
}

export const moveShape = (d: Diagram, id: string, x: number, y: number): Diagram => ({
  ...d,
  shapes: replace(d.shapes, id, (s) => ({ ...s, x: coord(x), y: coord(y) })),
});

/** Kéo một điểm nối tới `to`; cạnh đối diện đứng yên. */
export function resizeShape(d: Diagram, id: string, point: Point, to: XY): Diagram {
  return {
    ...d,
    shapes: replace(d.shapes, id, (s) => {
      const across = point === 'left' || point === 'right';
      const size = side(point === 'right' ? to.x - s.x : point === 'left' ? s.x + s.w - to.x : point === 'bottom' ? to.y - s.y : s.y + s.h - to.y);
      const squared = isSquared(s.kind);
      const w = across || squared ? size : s.w;
      const h = !across || squared ? size : s.h;
      // Trục không kéo giữ tâm; trục kéo giữ cạnh đối diện.
      const x = point === 'left' ? s.x + s.w - w : across ? s.x : s.x + (s.w - w) / 2;
      const y = point === 'top' ? s.y + s.h - h : across ? s.y + (s.h - h) / 2 : s.y;
      return { ...s, x: coord(x), y: coord(y), w, h };
    }),
  };
}

export function setShapeKind(d: Diagram, id: string, kind: ShapeKind): Diagram {
  return {
    ...d,
    shapes: replace(d.shapes, id, (s) => {
      if (!isSquared(kind)) return { ...s, kind };
      const size = Math.min(s.w, s.h);
      return { ...s, kind, x: coord(s.x + (s.w - size) / 2), y: coord(s.y + (s.h - size) / 2), w: size, h: size };
    }),
  };
}

export const patchShape = (d: Diagram, id: string, patch: Partial<Pick<Shape, 'stroke' | 'fill' | 'text'>>): Diagram => ({
  ...d,
  shapes: replace(d.shapes, id, (s) => ({ ...s, ...patch, text: clean(patch.text ?? s.text) })),
});

/** Màu nền khung; `null` là không màu (xóa trường). */
export function setBackground(d: Diagram, color: DiagramColor | null): Diagram {
  const { bg: _old, ...rest } = d;
  return color ? { ...rest, bg: color } : rest;
}

export interface TextFormat {
  bold?: boolean;
  italic?: boolean;
  underline?: boolean;
  ink?: DiagramColor | null;
  size?: number;
}

const fontStep = (size: number) => clamp(Math.round(size / FONT.step) * FONT.step, FONT.min, FONT.max);

/** Áp định dạng chữ lên một đối tượng. Giá trị mặc định thì xóa trường, để dữ liệu gọn và biểu đồ cũ không đổi. */
function formatted<T extends Formatted>(item: T, patch: TextFormat): T {
  const { bold: _b, italic: _i, underline: _u, ink: _k, size: _s, ...rest } = item;
  const next = { bold: item.bold, italic: item.italic, underline: item.underline, ink: item.ink, size: item.size, ...patch };
  const size = next.size === undefined ? undefined : fontStep(next.size);
  return {
    ...rest,
    ...(next.bold ? { bold: true as const } : {}),
    ...(next.italic ? { italic: true as const } : {}),
    ...(next.underline ? { underline: true as const } : {}),
    ...(next.ink ? { ink: next.ink } : {}),
    ...(size !== undefined && size !== FONT.base ? { size } : {}),
  } as T;
}

/** Định dạng chữ của hình. */
export const formatShape = (d: Diagram, id: string, patch: TextFormat): Diagram => ({
  ...d,
  shapes: replace(d.shapes, id, (shape) => formatted(shape, patch)),
});

/** Tăng (1) hoặc giảm (-1) cỡ chữ một bước. */
export function stepFont(d: Diagram, id: string, direction: 1 | -1): Diagram {
  const shape = d.shapes.find((s) => s.id === id);
  return shape ? formatShape(d, id, { size: fontSize(shape) + direction * FONT.step }) : d;
}

// ----- Textbox -----

/** Mảng rỗng thì bỏ hẳn khóa `texts`, để biểu đồ chưa dùng textbox lưu y như trước. */
function withTexts(d: Diagram, texts: TextBox[]): Diagram {
  const { texts: _old, ...rest } = d;
  return texts.length ? { ...rest, texts } : rest;
}
const textsOf = (d: Diagram) => d.texts ?? [];
const changeText = (d: Diagram, id: string, change: (box: TextBox) => TextBox): Diagram =>
  textsOf(d).some((t) => t.id === id) ? withTexts(d, replace(textsOf(d), id, change)) : d;

function withBox(d: Diagram, box: Omit<TextBox, 'id'>): { diagram: Diagram; id: string } | null {
  if (textsOf(d).length >= LIMITS.texts) return null;
  const id = newId();
  return { diagram: withTexts(d, [...textsOf(d), { ...box, id }]), id };
}

export const addText = (d: Diagram, center: XY) =>
  withBox(d, { x: coord(center.x - LIMITS.textWidth / 2), y: coord(center.y - 20), w: LIMITS.textWidth, text: '' });

export const moveText = (d: Diagram, id: string, x: number, y: number): Diagram =>
  changeText(d, id, (box) => ({ ...box, x: coord(x), y: coord(y) }));

export const resizeText = (d: Diagram, id: string, width: number): Diagram =>
  changeText(d, id, (box) => ({ ...box, w: clamp(width, LIMITS.minText, LIMITS.maxText) }));

/** Chữ và màu nền của ô; `bg: null` là không màu (xóa trường). */
export function patchText(d: Diagram, id: string, patch: { text?: string; bg?: DiagramColor | null }): Diagram {
  return changeText(d, id, (box) => {
    const { bg: _bg, ...rest } = box;
    const bg = patch.bg === undefined ? box.bg : patch.bg;
    return { ...rest, text: clean(patch.text ?? box.text), ...(bg ? { bg } : {}) };
  });
}

export const formatText = (d: Diagram, id: string, patch: TextFormat): Diagram => changeText(d, id, (box) => formatted(box, patch));

export function stepTextFont(d: Diagram, id: string, direction: 1 | -1): Diagram {
  const box = textsOf(d).find((t) => t.id === id);
  return box ? formatText(d, id, { size: (box.size ?? FONT.base) + direction * FONT.step }) : d;
}

const same = (a: Anchor, b: Anchor) => a.shape === b.shape && a.point === b.point;

export function addLink(d: Diagram, from: Anchor, to: Anchor): { diagram: Diagram; id: string } | null {
  const has = (anchor: Anchor) => d.shapes.some((s) => s.id === anchor.shape);
  const joined = d.links.some((l) => (same(l.from, from) && same(l.to, to)) || (same(l.from, to) && same(l.to, from)));
  if (d.links.length >= LIMITS.links || from.shape === to.shape || !has(from) || !has(to) || joined) return null;
  const id = newId();
  const link: Link = { id, from: { ...from }, to: { ...to }, ends: 'end', color: null, label: '' };
  return { diagram: { ...d, links: [...d.links, link] }, id };
}

export const patchLink = (d: Diagram, id: string, patch: Partial<Pick<Link, 'ends' | 'color' | 'label'>>): Diagram => ({
  ...d,
  links: replace(d.links, id, (l) => ({ ...l, ...patch, label: clean(patch.label ?? l.label) })),
});

const fit = (line: Line): Line => ({ ...line, x1: coord(line.x1), y1: coord(line.y1), x2: coord(line.x2), y2: coord(line.y2) });

function withLine(d: Diagram, line: Omit<Line, 'id'>): { diagram: Diagram; id: string } | null {
  if (d.lines.length >= LIMITS.lines) return null;
  const id = newId();
  return { diagram: { ...d, lines: [...d.lines, fit({ ...line, id })] }, id };
}

export const addLine = (d: Diagram, a: XY, b: XY) =>
  Math.hypot(b.x - a.x, b.y - a.y) < MIN_LINE ? null : withLine(d, { x1: a.x, y1: a.y, x2: b.x, y2: b.y, ends: 'none', color: null });

export const patchLine = (d: Diagram, id: string, patch: Partial<Omit<Line, 'id'>>): Diagram => ({
  ...d,
  lines: replace(d.lines, id, (l) => fit({ ...l, ...patch })),
});

/** Kẹp độ dời, không kẹp từng đầu, để đường không bị co lại ở mép. */
const shift = (delta: number, a: number, b: number) => clamp(delta, -LIMITS.coord - Math.min(a, b), LIMITS.coord - Math.max(a, b));

export const moveLine = (d: Diagram, id: string, dx: number, dy: number): Diagram => ({
  ...d,
  lines: replace(d.lines, id, (l) => {
    const x = shift(dx, l.x1, l.x2);
    const y = shift(dy, l.y1, l.y2);
    return { ...l, x1: l.x1 + x, x2: l.x2 + x, y1: l.y1 + y, y2: l.y2 + y };
  }),
});

export const removeObject = (d: Diagram, id: string): Diagram => ({
  ...withTexts(d, textsOf(d).filter((t) => t.id !== id)),
  shapes: d.shapes.filter((s) => s.id !== id),
  links: d.links.filter((l) => l.id !== id && l.from.shape !== id && l.to.shape !== id),
  lines: d.lines.filter((l) => l.id !== id),
});

export function duplicateObject(d: Diagram, id: string): { diagram: Diagram; id: string } | null {
  const shape = d.shapes.find((s) => s.id === id);
  if (shape) return withShape(d, { ...shape, x: coord(shape.x + COPY_OFFSET), y: coord(shape.y + COPY_OFFSET) });
  const box = textsOf(d).find((t) => t.id === id);
  if (box) return withBox(d, { ...box, x: coord(box.x + COPY_OFFSET), y: coord(box.y + COPY_OFFSET) });
  const line = d.lines.find((l) => l.id === id);
  if (!line) return null;
  return withLine(d, {
    ...line,
    x1: line.x1 + COPY_OFFSET,
    y1: line.y1 + COPY_OFFSET,
    x2: line.x2 + COPY_OFFSET,
    y2: line.y2 + COPY_OFFSET,
  });
}

export const setHeight = (d: Diagram, height: number): Diagram => ({ ...d, height: clamp(height, LIMITS.minHeight, LIMITS.maxHeight) });
