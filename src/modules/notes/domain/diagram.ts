/**
 * Biểu đồ nằm trong nội dung note. Web và máy chủ cùng kiểm bằng `parseDiagram`: chỉ nhận đúng trường và giá trị
 * dưới đây, màu là tên trong danh sách (không bao giờ là chuỗi CSS).
 */
export const SHAPE_KINDS = ['square', 'rectangle', 'triangle', 'diamond', 'circle', 'ellipse'] as const;
export const POINTS = ['top', 'right', 'bottom', 'left'] as const;
/** Đầu nhọn: `end` ở điểm thả chuột, `start` ở điểm bắt đầu. */
export const ENDS = ['none', 'end', 'start', 'both'] as const;
export const DIAGRAM_COLORS = ['red', 'orange', 'yellow', 'green', 'blue', 'purple'] as const;
export type ShapeKind = (typeof SHAPE_KINDS)[number];
export type Point = (typeof POINTS)[number];
export type Ends = (typeof ENDS)[number];
export type DiagramColor = (typeof DIAGRAM_COLORS)[number];

export interface XY {
  x: number;
  y: number;
}
/** Định dạng chữ; vắng là mặc định (không đậm, không nghiêng, không gạch chân, màu chính, cỡ `FONT.base`). */
export interface Formatted {
  bold?: true;
  italic?: true;
  underline?: true;
  ink?: DiagramColor;
  size?: number;
}
export interface Shape extends Formatted {
  id: string;
  kind: ShapeKind;
  x: number;
  y: number;
  w: number;
  h: number;
  stroke: DiagramColor | null;
  fill: DiagramColor | null;
  text: string;
}
/** Ô chữ tự do: không có điểm nối; cao theo chữ. `bg` là màu nền ô, vắng là không màu. */
export interface TextBox extends Formatted {
  id: string;
  x: number;
  y: number;
  w: number;
  text: string;
  bg?: DiagramColor;
}
export interface Anchor {
  shape: string;
  point: Point;
}
export interface Link {
  id: string;
  from: Anchor;
  to: Anchor;
  ends: Ends;
  color: DiagramColor | null;
  label: string;
}
export interface Line {
  id: string;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  ends: Ends;
  color: DiagramColor | null;
}
export interface Diagram {
  height: number;
  /** Màu nền khung; vắng là không màu. */
  bg?: DiagramColor;
  shapes: Shape[];
  links: Link[];
  lines: Line[];
  /** Ô chữ tự do; vắng khi chưa có ô nào. */
  texts?: TextBox[];
}

export const LIMITS = {
  shapes: 100,
  lines: 100,
  links: 200,
  texts: 100,
  minText: 40,
  maxText: 600,
  textWidth: 160,
  text: 200,
  minSide: 24,
  maxSide: 2000,
  coord: 10_000,
  minHeight: 200,
  maxHeight: 1200,
  height: 360,
} as const;

/** Cỡ chữ trong hình (px), đổi theo bước `step`. */
export const FONT = { min: 10, max: 32, step: 2, base: 14 } as const;
export const fontSize = (item: Formatted): number => item.size ?? FONT.base;

export const emptyDiagram = (): Diagram => ({ height: LIMITS.height, shapes: [], links: [], lines: [] });

export const isSquared = (kind: ShapeKind): boolean => kind === 'square' || kind === 'circle';

/** Điểm nối trên đường viền; cạnh trái, phải của tam giác là giữa cạnh xiên. */
export function anchorPoint({ kind, x, y, w, h }: Shape, point: Point): XY {
  const inset = kind === 'triangle' ? w / 4 : 0;
  if (point === 'top') return { x: x + w / 2, y };
  if (point === 'bottom') return { x: x + w / 2, y: y + h };
  return { x: point === 'left' ? x + inset : x + w - inset, y: y + h / 2 };
}

type Check = (value: unknown) => boolean;
const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);
/**
 * Đúng đủ các trường, mỗi trường qua được phép kiểm của nó. Trường `optional` được vắng; có mặt thì cũng phải qua
 * phép kiểm (vắng là mặc định, nên giá trị mặc định không được ghi ra).
 */
const record =
  (fields: Record<string, Check>, optional: Record<string, Check> = {}): Check =>
  (value) =>
    isObject(value) &&
    Object.keys(value).every((key) => Object.hasOwn(fields, key) || Object.hasOwn(optional, key)) &&
    Object.entries(fields).every(([key, check]) => Object.hasOwn(value, key) && check(value[key])) &&
    Object.entries(optional).every(([key, check]) => !Object.hasOwn(value, key) || check(value[key]));
const list =
  (item: Check, max: number): Check =>
  (value) =>
    Array.isArray(value) && value.length <= max && value.every(item);
const oneOf =
  (values: readonly string[]): Check =>
  (value) =>
    typeof value === 'string' && values.includes(value);
const between =
  (min: number, max: number): Check =>
  (value) =>
    typeof value === 'number' && value >= min && value <= max;
const id: Check = (value) => typeof value === 'string' && /^[\w-]{1,40}$/.test(value);
// PostgreSQL không lưu được NUL.
const text: Check = (value) => typeof value === 'string' && value.length <= LIMITS.text && !value.includes('\u0000');
const color: Check = (value) => value === null || oneOf(DIAGRAM_COLORS)(value);
const coord = between(-LIMITS.coord, LIMITS.coord);
const side = between(LIMITS.minSide, LIMITS.maxSide);
const anchor = record({ shape: id, point: oneOf(POINTS) });
const named: Check = oneOf(DIAGRAM_COLORS);
const flag: Check = (value) => value === true;
const fontCheck: Check = (value) =>
  Number.isInteger(value) && (value as number) >= FONT.min && (value as number) <= FONT.max && (value as number) % FONT.step === 0;

const formatted = { bold: flag, italic: flag, underline: flag, ink: named, size: fontCheck };
const isShape = record({ id, kind: oneOf(SHAPE_KINDS), x: coord, y: coord, w: side, h: side, stroke: color, fill: color, text }, formatted);
const isTextBox = record({ id, x: coord, y: coord, w: between(LIMITS.minText, LIMITS.maxText), text }, { ...formatted, bg: named });

const isDiagram = record(
  {
    height: between(LIMITS.minHeight, LIMITS.maxHeight),
    shapes: list(isShape, LIMITS.shapes),
    links: list(record({ id, from: anchor, to: anchor, ends: oneOf(ENDS), color, label: text }), LIMITS.links),
    lines: list(record({ id, x1: coord, y1: coord, x2: coord, y2: coord, ends: oneOf(ENDS), color }), LIMITS.lines),
  },
  { bg: named, texts: list(isTextBox, LIMITS.texts) },
);

/** Mã không trùng giữa mọi đối tượng; đường nối đi giữa hai hình có thật và khác nhau. */
function consistent({ shapes, links, lines, texts = [] }: Diagram): boolean {
  const ids = [...shapes, ...links, ...lines, ...texts].map((item) => item.id);
  const known = new Set(shapes.map((item) => item.id));
  return new Set(ids).size === ids.length && links.every(({ from, to }) => from.shape !== to.shape && known.has(from.shape) && known.has(to.shape));
}

export const parseDiagram = (value: unknown): Diagram | null =>
  isDiagram(value) && consistent(value as Diagram) ? (value as Diagram) : null;
