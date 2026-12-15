/**
 * Nội dung note là JSON của trình soạn, không bao giờ là HTML. Dữ liệu từ request hay API chỉ được nhận khi mọi
 * khối, định dạng và thuộc tính nằm trong danh sách dưới đây. Thêm định dạng cho trình soạn thì thêm ở đây.
 */
import { parseDiagram } from './diagram';

export interface RichMark {
  type: string;
  attrs?: Record<string, unknown>;
}
export interface RichNode {
  type: string;
  attrs?: Record<string, unknown>;
  content?: RichNode[];
  marks?: RichMark[];
  text?: string;
}
export type RichDoc = RichNode & { type: 'doc' };

export const EMPTY_DOC: RichDoc = { type: 'doc', content: [{ type: 'paragraph' }] };
/** Số tầng khối lồng nhau tối đa; chặn tài liệu làm tràn ngăn xếp. */
export const MAX_NESTING = 30;
const MAX_HREF = 2000;

export const isSafeHref = (href: unknown): boolean =>
  typeof href === 'string' && href.length <= MAX_HREF && /^(https?:|mailto:)/i.test(href);

export const contentBytes = (doc: RichDoc): number => new TextEncoder().encode(JSON.stringify(doc)).length;

type Check = (value: unknown) => boolean;
const int = (min: number, max: number): Check => (v) => Number.isInteger(v) && (v as number) >= min && (v as number) <= max;
/** Kéo cột của ô gộp chia đều cho số lẻ. */
const width: Check = (v) => typeof v === 'number' && Number.isFinite(v) && v >= 0 && v <= 10_000;
const optionalText = (max: number): Check => (v) => v === null || (typeof v === 'string' && v.length <= max);

const INLINE = ['text', 'hardBreak'];
const BLOCKS = ['paragraph', 'heading', 'bulletList', 'orderedList', 'taskList', 'blockquote', 'codeBlock', 'horizontalRule', 'table'];
const CELL = {
  attrs: {
    colspan: int(1, 1000),
    rowspan: int(1, 1000),
    colwidth: (v: unknown) => v === null || (Array.isArray(v) && v.length <= 1000 && v.every(width)),
  },
  children: BLOCKS,
};

/** `children`: khối được phép nằm trong; bỏ trống thì không có khối con. */
const NODES: Record<string, { attrs?: Record<string, Check>; required?: string; children?: string[]; inline?: boolean }> = {
  // Biểu đồ chỉ nằm ở cấp ngoài cùng.
  doc: { children: [...BLOCKS, 'diagram'] },
  diagram: { attrs: { data: (v) => parseDiagram(v) !== null }, required: 'data' },
  paragraph: { children: INLINE },
  heading: { attrs: { level: int(1, 3) }, children: INLINE },
  bulletList: { children: ['listItem'] },
  orderedList: { attrs: { start: int(0, 1_000_000), type: optionalText(1) }, children: ['listItem'] },
  listItem: { children: BLOCKS },
  taskList: { children: ['taskItem'] },
  taskItem: { attrs: { checked: (v) => typeof v === 'boolean' }, children: BLOCKS },
  blockquote: { children: BLOCKS },
  codeBlock: { attrs: { language: optionalText(40) }, children: ['text'] },
  horizontalRule: {},
  table: { children: ['tableRow'] },
  tableRow: { children: ['tableCell', 'tableHeader'] },
  tableCell: CELL,
  tableHeader: CELL,
  text: { inline: true },
  hardBreak: { inline: true },
};

const MARKS: Record<string, { attrs?: Record<string, Check>; required?: string }> = {
  bold: {},
  italic: {},
  underline: {},
  strike: {},
  code: {},
  link: {
    attrs: { href: isSafeHref, target: optionalText(40), rel: optionalText(100), class: optionalText(200), title: optionalText(500) },
    required: 'href',
  },
};

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);
const onlyKeys = (value: object, keys: string[]) => Object.keys(value).every((key) => keys.includes(key));
const attrsMatch = (attrs: unknown, allowed: Record<string, Check> = {}) =>
  attrs === undefined ||
  (isObject(attrs) && Object.entries(attrs).every(([key, value]) => Object.hasOwn(allowed, key) && allowed[key](value)));

function isMark(value: unknown): boolean {
  if (!isObject(value) || !onlyKeys(value, ['type', 'attrs'])) return false;
  const { type, attrs } = value;
  if (typeof type !== 'string' || !Object.hasOwn(MARKS, type)) return false;
  const { attrs: allowed, required } = MARKS[type];
  if (required && !(isObject(attrs) && Object.hasOwn(attrs, required))) return false;
  return attrsMatch(attrs, allowed);
}

function isNode(value: unknown, expected: string[], depth: number): boolean {
  if (depth > MAX_NESTING || !isObject(value) || !onlyKeys(value, ['type', 'attrs', 'content', 'marks', 'text'])) return false;
  const { type, attrs, content, marks, text } = value;
  if (typeof type !== 'string' || !expected.includes(type)) return false;
  const spec = NODES[type];
  if (spec.required && !(isObject(attrs) && Object.hasOwn(attrs, spec.required))) return false;
  if (!attrsMatch(attrs, spec.attrs)) return false;
  if (marks !== undefined && !(spec.inline && Array.isArray(marks) && marks.every(isMark))) return false;
  // ProseMirror không nhận khối chữ rỗng; PostgreSQL không lưu được NUL.
  if (type === 'text' ? typeof text !== 'string' || text === '' || text.includes('\u0000') : text !== undefined) return false;
  if (content === undefined) return true;
  return !!spec.children && Array.isArray(content) && content.every((child) => isNode(child, spec.children!, depth + 1));
}

const keep = (attrs: Record<string, unknown>, allowed: Record<string, Check> = {}) =>
  Object.fromEntries(Object.entries(attrs).filter(([key, value]) => Object.hasOwn(allowed, key) && allowed[key](value)));

function cleanMark(mark: RichMark): RichMark[] {
  if (!Object.hasOwn(MARKS, mark.type)) return [];
  const { attrs: allowed, required } = MARKS[mark.type];
  const attrs = mark.attrs && keep(mark.attrs, allowed);
  if (required && !(attrs && Object.hasOwn(attrs, required))) return [];
  return [attrs ? { type: mark.type, attrs } : { type: mark.type }];
}

function cleanNode(node: RichNode): RichNode {
  // Bỏ `data` sai của biểu đồ là mất hình mà không ai biết: để nguyên cho `parseDoc` từ chối.
  if (node.type === 'diagram') return node;
  const clean = { ...node };
  if (clean.attrs) clean.attrs = keep(clean.attrs, Object.hasOwn(NODES, node.type) ? NODES[node.type].attrs : {});
  if (clean.marks) clean.marks = clean.marks.flatMap(cleanMark);
  if (clean.content) clean.content = clean.content.map(cleanNode);
  return clean;
}

/**
 * Bỏ định dạng, thuộc tính ngoài danh sách (thường do nội dung dán để lại) trước khi gửi, để một thuộc tính lạ không
 * làm cả note hết lưu được; thuộc tính thiếu thì trình soạn dùng mặc định. Cấu trúc (lồng quá sâu) không sửa ở đây.
 */
export const cleanDoc = (doc: RichDoc): RichDoc => cleanNode(doc) as RichDoc;

/** `null` khi có bất kỳ phần nào ngoài danh sách. Không kiểm dung lượng: nơi gọi dùng `contentBytes`. */
export const parseDoc = (value: unknown): RichDoc | null => (isNode(value, ['doc'], 1) ? (value as RichDoc) : null);
