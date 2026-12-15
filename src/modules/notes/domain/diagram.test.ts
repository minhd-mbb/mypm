import { describe, expect, it } from 'vitest';
import { anchorPoint, emptyDiagram, LIMITS, parseDiagram, type Diagram, type Shape, type TextBox } from './diagram';

const shape = (id: string, patch: Partial<Shape> = {}): Shape => ({
  id,
  kind: 'rectangle',
  x: 0,
  y: 0,
  w: 100,
  h: 80,
  stroke: null,
  fill: null,
  text: '',
  ...patch,
});
const full = (): Diagram => ({
  height: 360,
  shapes: [shape('a'), shape('b', { x: 200, stroke: 'red', fill: 'blue', text: 'Bước 2' })],
  links: [{ id: 'l1', from: { shape: 'a', point: 'right' }, to: { shape: 'b', point: 'left' }, ends: 'end', color: null, label: '' }],
  lines: [{ id: 'n1', x1: 0, y1: 100, x2: 50, y2: 120, ends: 'none', color: 'green' }],
});
const broken = (change: (d: Diagram) => unknown) => parseDiagram(change(structuredClone(full())));
/** Sửa một trường của đối tượng đầu tiên, kể cả giá trị sai kiểu. */
const first = (list: 'shapes' | 'links' | 'lines', patch: object) =>
  broken((d) => ({ ...d, [list]: [{ ...d[list][0], ...patch }, ...d[list].slice(1)] }));

describe('parseDiagram', () => {
  it('nhận biểu đồ trống và biểu đồ đủ ba loại đối tượng', () => {
    expect(parseDiagram(emptyDiagram())).toEqual({ height: 360, shapes: [], links: [], lines: [] });
    expect(parseDiagram(full())).toEqual(full());
  });

  it('từ chối thứ không phải biểu đồ, thiếu trường, trường lạ', () => {
    for (const value of [null, 1, 'x', [], {}, { height: 360, shapes: [], links: [] }]) expect(parseDiagram(value)).toBeNull();
    expect(broken((d) => ({ ...d, extra: 1 }))).toBeNull();
    expect(first('shapes', { onclick: 'x' })).toBeNull();
    expect(broken((d) => ({ ...d, links: [{ ...d.links[0], from: { shape: 'a', point: 'right', x: 1 } }] }))).toBeNull();
  });

  it('từ chối loại hình lạ, màu là chuỗi CSS, số không hữu hạn, NUL trong chữ', () => {
    expect(first('shapes', { kind: 'star' })).toBeNull();
    expect(first('shapes', { stroke: '#ff0000' })).toBeNull();
    expect(first('shapes', { fill: 'url(x)' })).toBeNull();
    expect(first('lines', { color: 'var(--x)' })).toBeNull();
    expect(first('shapes', { x: Infinity })).toBeNull();
    expect(first('lines', { x2: NaN })).toBeNull();
    expect(first('shapes', { text: 'a\u0000b' })).toBeNull();
    expect(first('links', { label: 'a\u0000b' })).toBeNull();
    expect(first('links', { ends: 'arrow' })).toBeNull();
    expect(first('links', { from: { shape: 'a', point: 'center' } })).toBeNull();
  });

  it('từ chối mã trùng, mã lạ, đường nối tới hình không có, nối hình với chính nó', () => {
    expect(first('lines', { id: 'a' })).toBeNull();
    expect(first('shapes', { id: 'b' })).toBeNull();
    expect(first('lines', { id: 'a b' })).toBeNull();
    expect(first('links', { to: { shape: 'zz', point: 'left' } })).toBeNull();
    expect(first('links', { to: { shape: 'a', point: 'left' } })).toBeNull();
  });

  it('từ chối quá trần số lượng, chữ, cỡ, tọa độ, chiều cao', () => {
    const many = <T,>(count: number, make: (i: number) => T) => Array.from({ length: count }, (_, i) => make(i));
    expect(parseDiagram({ ...emptyDiagram(), shapes: many(LIMITS.shapes, (i) => shape(`s${i}`)) })).not.toBeNull();
    expect(parseDiagram({ ...emptyDiagram(), shapes: many(LIMITS.shapes + 1, (i) => shape(`s${i}`)) })).toBeNull();
    expect(broken((d) => ({ ...d, lines: many(LIMITS.lines + 1, (i) => ({ ...d.lines[0], id: `n${i}` })) }))).toBeNull();
    expect(broken((d) => ({ ...d, links: many(LIMITS.links + 1, (i) => ({ ...d.links[0], id: `l${i}` })) }))).toBeNull();
    expect(first('shapes', { text: 'x'.repeat(201) })).toBeNull();
    expect(first('shapes', { w: 23 })).toBeNull();
    expect(first('shapes', { h: 2001 })).toBeNull();
    expect(first('shapes', { y: -10_001 })).toBeNull();
    expect(first('lines', { y1: 10_001 })).toBeNull();
    expect(broken((d) => ({ ...d, height: 199 }))).toBeNull();
    expect(broken((d) => ({ ...d, height: 1201 }))).toBeNull();
  });
});

describe('anchorPoint', () => {
  it('nằm trên đường viền của hình', () => {
    const rect = shape('a');
    expect([anchorPoint(rect, 'top'), anchorPoint(rect, 'right'), anchorPoint(rect, 'bottom'), anchorPoint(rect, 'left')]).toEqual([
      { x: 50, y: 0 },
      { x: 100, y: 40 },
      { x: 50, y: 80 },
      { x: 0, y: 40 },
    ]);
    const triangle = shape('t', { kind: 'triangle', x: 10, y: 20 });
    expect([anchorPoint(triangle, 'top'), anchorPoint(triangle, 'right'), anchorPoint(triangle, 'bottom'), anchorPoint(triangle, 'left')]).toEqual([
      { x: 60, y: 20 },
      { x: 85, y: 60 },
      { x: 60, y: 100 },
      { x: 35, y: 60 },
    ]);
  });
});

describe('trường tùy chọn: nền khung và định dạng chữ', () => {
  it('biểu đồ cũ (không có trường mới) vẫn hợp lệ', () => {
    expect(parseDiagram(full())).not.toBeNull();
  });

  it('nhận từng trường mới đúng', () => {
    const d = { ...full(), bg: 'yellow' as const };
    d.shapes[0] = shape('a', { bold: true, italic: true, underline: true, ink: 'purple', size: 24 });
    expect(parseDiagram(d)).toEqual(d);
    expect(first('shapes', { size: 10 })).not.toBeNull();
    expect(first('shapes', { size: 32 })).not.toBeNull();
  });

  it.each([
    ['bold: false', { bold: false }],
    ['italic: 1', { italic: 1 }],
    ['underline: "true"', { underline: 'true' }],
    ['ink không có trong danh sách', { ink: 'pink' }],
    ['ink: null', { ink: null }],
    ['ink là chuỗi CSS', { ink: 'url(x)' }],
    ['size dưới 10', { size: 9 }],
    ['size trên 32', { size: 33 }],
    ['size lẻ', { size: 15 }],
    ['size không phải số nguyên', { size: 12.5 }],
    ['size NaN', { size: Number.NaN }],
    ['size là chuỗi', { size: '14' }],
  ])('từ chối hình có %s', (_name, patch) => {
    expect(first('shapes', patch)).toBeNull();
  });

  it.each([null, 'pink', 1, 'url(x)'])('từ chối nền khung %j', (bg) => {
    expect(broken((d) => ({ ...d, bg }))).toBeNull();
  });
});

describe('textbox (texts)', () => {
  const box = (id: string, patch: Partial<TextBox> = {}): TextBox => ({ id, x: 10, y: 20, w: 160, text: 'Chú thích', ...patch });
  const withTexts = (texts: unknown) => ({ ...full(), texts });

  it('không có texts vẫn hợp lệ; ô đủ trường được nhận y nguyên, kể cả định dạng và nền', () => {
    expect(parseDiagram(full())).not.toBeNull();
    const d = withTexts([box('t1'), box('t2', { bold: true, italic: true, underline: true, ink: 'blue', size: 20, bg: 'yellow' })]);
    expect(parseDiagram(d)).toEqual(d);
    expect(parseDiagram(withTexts([]))).not.toBeNull();
  });

  it.each([
    ['thiếu text', () => ({ id: 't', x: 0, y: 0, w: 100 })],
    ['thiếu w', () => ({ id: 't', x: 0, y: 0, text: '' })],
    ['trường lạ', () => box('t', { extra: 1 } as never)],
    ['w dưới 40', () => box('t', { w: 39 })],
    ['w trên 600', () => box('t', { w: 601 })],
    ['w không phải số', () => box('t', { w: '100' as never })],
    ['x ngoài trần', () => box('t', { x: LIMITS.coord + 1 })],
    ['chữ quá 200 ký tự', () => box('t', { text: 'a'.repeat(201) })],
    ['chữ có NUL', () => box('t', { text: 'a\u0000b' })],
    ['bg không có trong danh sách', () => box('t', { bg: 'pink' as never })],
    ['bg: null', () => box('t', { bg: null as never })],
    ['ink: null', () => box('t', { ink: null as never })],
    ['size lẻ', () => box('t', { size: 15 })],
    ['bold: false', () => box('t', { bold: false as never })],
    ['mã sai', () => box('bad id!')],
  ])('từ chối ô %s', (_name, make) => {
    expect(parseDiagram(withTexts([make()]))).toBeNull();
  });

  it('cho tối đa 100 ô, ô thứ 101 thì từ chối', () => {
    const many = (count: number) => Array.from({ length: count }, (_, i) => box(`t${i}`));
    expect(parseDiagram(withTexts(many(100)))).not.toBeNull();
    expect(parseDiagram(withTexts(many(101)))).toBeNull();
  });

  it('texts phải là mảng; mã không được trùng với hình, đường nối, đường rời hay ô khác', () => {
    expect(parseDiagram(withTexts(null))).toBeNull();
    expect(parseDiagram(withTexts({}))).toBeNull();
    expect(parseDiagram(withTexts([box('t1'), box('t1')]))).toBeNull();
    expect(parseDiagram(withTexts([box('a')]))).toBeNull();
  });

  it('size 14 (mặc định) vẫn được nhận nếu ai đó ghi ra', () => {
    expect(parseDiagram(withTexts([box('t', { size: 14 })]))).not.toBeNull();
  });
});
