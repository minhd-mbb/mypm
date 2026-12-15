import { describe, expect, it } from 'vitest';
import { emptyDiagram, FONT, fontSize, LIMITS, parseDiagram, SHAPE_KINDS, type Diagram, type ShapeKind } from './diagram';
import * as ops from './diagramOps';

/** Kết quả nào cũng phải lưu được. */
const valid = (d: Diagram) => {
  expect(parseDiagram(d)).not.toBeNull();
  return d;
};
const add = (d: Diagram, kind: ShapeKind, x = 200, y = 100) => {
  const made = ops.addShape(d, kind, { x, y })!;
  return { d: valid(made.diagram), id: made.id };
};
/** Hai chữ nhật, tâm (200, 100) và (500, 100). */
const pair = () => {
  const a = add(emptyDiagram(), 'rectangle');
  const b = add(a.d, 'rectangle', 500);
  return { d: b.d, a: a.id, b: b.id };
};
const linked = () => {
  const { d, a, b } = pair();
  const made = ops.addLink(d, { shape: a, point: 'right' }, { shape: b, point: 'left' })!;
  return { d: valid(made.diagram), a, b, link: made.id };
};
const shapeOf = (d: Diagram, id: string) => d.shapes.find((s) => s.id === id)!;

describe('hình', () => {
  it('thêm đúng cỡ mặc định, tâm ở chỗ chỉ định', () => {
    const sizes = SHAPE_KINDS.map((kind) => {
      const made = add(emptyDiagram(), kind);
      const s = shapeOf(made.d, made.id);
      return [kind, s.w, s.h, s.x + s.w / 2, s.y + s.h / 2];
    });
    expect(sizes).toEqual([
      ['square', 100, 100, 200, 100],
      ['rectangle', 160, 90, 200, 100],
      ['triangle', 120, 100, 200, 100],
      ['diamond', 140, 100, 200, 100],
      ['circle', 100, 100, 200, 100],
      ['ellipse', 160, 90, 200, 100],
    ]);
  });

  it('dời, làm tròn và kẹp trong tọa độ cho phép; không sửa bản cũ', () => {
    const made = add(emptyDiagram(), 'rectangle');
    const before = structuredClone(made.d);
    expect(shapeOf(valid(ops.moveShape(made.d, made.id, 10.6, 99_999)), made.id)).toMatchObject({ x: 11, y: LIMITS.coord });
    expect(made.d).toEqual(before);
  });

  it('đổi cỡ từ một điểm nối, cạnh đối diện đứng yên, không nhỏ quá 24', () => {
    const made = add(emptyDiagram(), 'rectangle');
    // Chữ nhật tâm (200, 100): x 120, y 55, rộng 160, cao 90.
    const at = (point: 'top' | 'right' | 'bottom' | 'left', x: number, y: number) => {
      const { x: left, y: top, w, h } = shapeOf(valid(ops.resizeShape(made.d, made.id, point, { x, y })), made.id);
      return [left, top, w, h];
    };
    expect(at('right', 320, 0)).toEqual([120, 55, 200, 90]);
    expect(at('left', 100, 0)).toEqual([100, 55, 180, 90]);
    expect(at('top', 0, 25)).toEqual([120, 25, 160, 120]);
    expect(at('bottom', 0, 205)).toEqual([120, 55, 160, 150]);
    expect(at('right', 0, 0)).toEqual([120, 55, 24, 90]);
    expect(at('left', 900, 0)).toEqual([256, 55, 24, 90]);
  });

  it('vuông và tròn đổi cỡ vẫn đều cạnh, giữ tâm theo trục kia', () => {
    const made = add(emptyDiagram(), 'circle');
    const bigger = shapeOf(valid(ops.resizeShape(made.d, made.id, 'right', { x: 290, y: 0 })), made.id);
    expect(bigger).toMatchObject({ x: 150, y: 30, w: 140, h: 140 });
    const taller = shapeOf(valid(ops.resizeShape(made.d, made.id, 'top', { x: 0, y: 10 })), made.id);
    expect(taller).toMatchObject({ x: 130, y: 10, w: 140, h: 140 });
  });

  it('đổi loại giữ vị trí và đường nối; sang vuông, tròn lấy cạnh ngắn hơn', () => {
    const { d, a, link } = linked();
    const diamond = shapeOf(valid(ops.setShapeKind(d, a, 'diamond')), a);
    expect(diamond).toMatchObject({ kind: 'diamond', x: 120, y: 55, w: 160, h: 90 });
    const circle = valid(ops.setShapeKind(d, a, 'circle'));
    expect(shapeOf(circle, a)).toMatchObject({ x: 155, y: 55, w: 90, h: 90 });
    expect(circle.links.map((l) => l.id)).toEqual([link]);
  });

  it('đổi màu và chữ; chữ quá dài bị cắt, NUL bị bỏ', () => {
    const made = add(emptyDiagram(), 'square');
    const d = valid(ops.patchShape(made.d, made.id, { stroke: 'red', fill: 'blue', text: `a\u0000${'x'.repeat(300)}` }));
    expect(shapeOf(d, made.id)).toMatchObject({ stroke: 'red', fill: 'blue', text: `a${'x'.repeat(199)}` });
  });
});

describe('đường nối', () => {
  it('mặc định mũi tên ở điểm thả', () => {
    const { d, a, b } = linked();
    expect(d.links).toEqual([
      expect.objectContaining({ from: { shape: a, point: 'right' }, to: { shape: b, point: 'left' }, ends: 'end', color: null, label: '' }),
    ]);
  });

  it('không nối hình với chính nó, không tạo đường trùng, không nối hình không có', () => {
    const { d, a, b } = linked();
    expect(ops.addLink(d, { shape: a, point: 'top' }, { shape: a, point: 'bottom' })).toBeNull();
    expect(ops.addLink(d, { shape: a, point: 'right' }, { shape: b, point: 'left' })).toBeNull();
    expect(ops.addLink(d, { shape: b, point: 'left' }, { shape: a, point: 'right' })).toBeNull();
    expect(ops.addLink(d, { shape: a, point: 'right' }, { shape: 'zz', point: 'left' })).toBeNull();
    expect(ops.addLink(d, { shape: a, point: 'bottom' }, { shape: b, point: 'left' })).not.toBeNull();
  });

  it('đổi kiểu, màu, nhãn', () => {
    const { d, link } = linked();
    expect(valid(ops.patchLink(d, link, { ends: 'both', color: 'green', label: 'thì' })).links[0]).toMatchObject({
      ends: 'both',
      color: 'green',
      label: 'thì',
    });
  });
});

describe('đường rời', () => {
  it('thêm, sửa đầu, dời cả đường; ngắn hơn 10 thì không tạo', () => {
    expect(ops.addLine(emptyDiagram(), { x: 0, y: 0 }, { x: 6, y: 6 })).toBeNull();
    const made = ops.addLine(emptyDiagram(), { x: 0.4, y: 0 }, { x: 100, y: 50 })!;
    expect(valid(made.diagram).lines).toEqual([{ id: made.id, x1: 0, y1: 0, x2: 100, y2: 50, ends: 'none', color: null }]);
    const moved = valid(ops.moveLine(valid(ops.patchLine(made.diagram, made.id, { x2: 80, ends: 'start' })), made.id, 10, -5));
    expect(moved.lines[0]).toMatchObject({ x1: 10, y1: -5, x2: 90, y2: 45, ends: 'start' });
  });

  it('dời sát mép tọa độ thì giữ nguyên chiều dài', () => {
    const made = ops.addLine(emptyDiagram(), { x: 0, y: 0 }, { x: 100, y: 0 })!;
    expect(valid(ops.moveLine(made.diagram, made.id, 99_999, 0)).lines[0]).toMatchObject({ x1: 9900, x2: 10_000 });
  });
});

describe('xóa, nhân bản, chiều cao, trần', () => {
  it('xóa hình thì xóa luôn đường nối của hình; xóa đường thì hình còn', () => {
    const { d, a, b, link } = linked();
    const gone = valid(ops.removeObject(d, a));
    expect([gone.shapes.map((s) => s.id), gone.links]).toEqual([[b], []]);
    expect(valid(ops.removeObject(d, link)).shapes).toHaveLength(2);
  });

  it('nhân bản hình và đường rời lệch 20; đường nối không nhân bản', () => {
    const { d, a, link } = linked();
    const copy = ops.duplicateObject(d, a)!;
    expect(shapeOf(valid(copy.diagram), copy.id)).toMatchObject({ x: 140, y: 75, w: 160, h: 90 });
    expect(copy.id).not.toBe(a);
    expect(ops.duplicateObject(d, link)).toBeNull();
    const line = ops.addLine(d, { x: 0, y: 0 }, { x: 40, y: 0 })!;
    const twin = ops.duplicateObject(line.diagram, line.id)!;
    expect(valid(twin.diagram).lines[1]).toMatchObject({ x1: 20, y1: 20, x2: 60, y2: 20 });
  });

  it('chiều cao kẹp trong 200–1200', () => {
    expect(ops.setHeight(emptyDiagram(), 10).height).toBe(200);
    expect(ops.setHeight(emptyDiagram(), 9999).height).toBe(1200);
    expect(ops.setHeight(emptyDiagram(), 400.7).height).toBe(401);
  });

  it('chạm trần thì không thêm nữa', () => {
    let d = emptyDiagram();
    for (let i = 0; i < LIMITS.shapes; i++) d = add(d, 'square').d;
    expect(ops.addShape(d, 'square', { x: 0, y: 0 })).toBeNull();
    expect(ops.duplicateObject(d, d.shapes[0].id)).toBeNull();
    let lines = emptyDiagram();
    for (let i = 0; i < LIMITS.lines; i++) lines = ops.addLine(lines, { x: 0, y: 0 }, { x: 40, y: 0 })!.diagram;
    expect(ops.addLine(lines, { x: 0, y: 0 }, { x: 40, y: 0 })).toBeNull();
  });
});

describe('nền khung và định dạng chữ', () => {
  it('setBackground đặt và xóa nền khung', () => {
    const d = valid(ops.setBackground(emptyDiagram(), 'green'));
    expect(d.bg).toBe('green');
    const none = valid(ops.setBackground(d, null));
    expect('bg' in none).toBe(false);
  });

  it('formatShape bật, tắt; giá trị mặc định thì xóa hẳn trường', () => {
    const { d, id } = add(emptyDiagram(), 'rectangle');
    const on = valid(ops.formatShape(d, id, { bold: true, italic: true, underline: true, ink: 'red', size: 20 }));
    expect(shapeOf(on, id)).toMatchObject({ bold: true, italic: true, underline: true, ink: 'red', size: 20 });
    const off = valid(ops.formatShape(on, id, { bold: false, italic: false, underline: false, ink: null, size: FONT.base }));
    const keys = Object.keys(shapeOf(off, id));
    for (const key of ['bold', 'italic', 'underline', 'ink', 'size']) expect(keys).not.toContain(key);
  });

  it('size làm tròn về số chẵn và kẹp trong 10–32', () => {
    const { d, id } = add(emptyDiagram(), 'square');
    const sized = (size: number) => fontSize(ops.formatShape(d, id, { size }).shapes[0]);
    expect([sized(13), sized(11), sized(9), sized(40), sized(10), sized(32)]).toEqual([14, 12, 10, 32, 10, 32]);
  });

  it('stepFont đổi một bước từ cỡ mặc định và dừng ở hai đầu', () => {
    const { d, id } = add(emptyDiagram(), 'square');
    const up = ops.stepFont(d, id, 1);
    expect(fontSize(shapeOf(up, id))).toBe(16);
    expect(fontSize(shapeOf(ops.stepFont(up, id, -1), id))).toBe(14);
    let big = d;
    for (let i = 0; i < 30; i++) big = ops.stepFont(big, id, 1);
    expect(fontSize(shapeOf(valid(big), id))).toBe(FONT.max);
    let small = d;
    for (let i = 0; i < 30; i++) small = ops.stepFont(small, id, -1);
    expect(fontSize(shapeOf(valid(small), id))).toBe(FONT.min);
  });

  it('nhân bản giữ định dạng chữ', () => {
    const { d, id } = add(emptyDiagram(), 'rectangle');
    const styled = ops.formatShape(d, id, { bold: true, ink: 'blue', size: 18 });
    const copy = valid(ops.duplicateObject(styled, id)!.diagram).shapes[1];
    expect(copy).toMatchObject({ bold: true, ink: 'blue', size: 18 });
  });
});

describe('textbox', () => {
  const one = () => {
    const made = ops.addText(emptyDiagram(), { x: 300, y: 150 })!;
    return { d: valid(made.diagram), id: made.id };
  };

  it('addText đặt ô quanh tâm, chữ rỗng, không định dạng; biểu đồ lưu được', () => {
    const { d, id } = one();
    expect(d.texts).toEqual([{ id, x: 220, y: 130, w: 160, text: '' }]);
  });

  it('đủ 100 ô thì addText trả null', () => {
    let d = emptyDiagram();
    for (let i = 0; i < LIMITS.texts; i++) d = ops.addText(d, { x: i, y: i })!.diagram;
    expect(d.texts).toHaveLength(100);
    expect(ops.addText(d, { x: 0, y: 0 })).toBeNull();
  });

  it('moveText kẹp trong trần; resizeText kẹp 40–600', () => {
    const { d, id } = one();
    expect(ops.moveText(d, id, 50.4, -20).texts![0]).toMatchObject({ x: 50, y: -20 });
    expect(ops.moveText(d, id, 99_999, -99_999).texts![0]).toMatchObject({ x: LIMITS.coord, y: -LIMITS.coord });
    expect(ops.resizeText(d, id, 10).texts![0].w).toBe(LIMITS.minText);
    expect(ops.resizeText(d, id, 9999).texts![0].w).toBe(LIMITS.maxText);
    expect(ops.resizeText(d, id, 250.6).texts![0].w).toBe(251);
  });

  it('patchText ghi chữ (cắt 200, bỏ NUL) và nền; nền null thì xóa trường', () => {
    const { d, id } = one();
    const typed = ops.patchText(d, id, { text: `a\u0000${'b'.repeat(300)}` });
    expect(typed.texts![0].text).toHaveLength(200);
    expect(typed.texts![0].text).not.toContain('\u0000');
    const tinted = valid(ops.patchText(d, id, { bg: 'green' }));
    expect(tinted.texts![0].bg).toBe('green');
    expect('bg' in ops.patchText(tinted, id, { bg: null }).texts![0]).toBe(false);
  });

  it('formatText và stepTextFont giống hình: mặc định thì xóa trường, cỡ chẵn 10–32', () => {
    const { d, id } = one();
    const bold = valid(ops.formatText(d, id, { bold: true, ink: 'red', size: 21 }));
    expect(bold.texts![0]).toMatchObject({ bold: true, ink: 'red', size: 22 });
    const back = ops.formatText(bold, id, { bold: false, ink: null, size: FONT.base });
    expect(back.texts![0]).toEqual(d.texts![0]);
    let stepped = d;
    for (let i = 0; i < 20; i++) stepped = ops.stepTextFont(stepped, id, 1);
    expect(stepped.texts![0].size).toBe(FONT.max);
    for (let i = 0; i < 20; i++) stepped = ops.stepTextFont(stepped, id, -1);
    expect(stepped.texts![0].size).toBe(FONT.min);
    expect(ops.stepTextFont(d, 'khong-co', 1)).toBe(d);
  });

  it('nhân bản giữ định dạng, lệch 20, mã mới; xóa ô thì mảng rỗng được bỏ hẳn khóa texts', () => {
    const { d, id } = one();
    const styled = ops.formatText(ops.patchText(d, id, { text: 'Nhãn', bg: 'blue' }), id, { italic: true });
    const copy = ops.duplicateObject(styled, id)!;
    valid(copy.diagram);
    expect(copy.id).not.toBe(id);
    expect(copy.diagram.texts![1]).toMatchObject({ text: 'Nhãn', bg: 'blue', italic: true, x: 240, y: 150 });
    expect('texts' in ops.removeObject(d, id)).toBe(false);
    expect(ops.removeObject(copy.diagram, id).texts).toHaveLength(1);
  });

  it('nhân bản ở trần 100 ô thì null; thao tác trên mã không tồn tại không đổi gì', () => {
    let d = emptyDiagram();
    for (let i = 0; i < LIMITS.texts; i++) d = ops.addText(d, { x: i, y: i })!.diagram;
    expect(ops.duplicateObject(d, d.texts![0].id)).toBeNull();
    expect(ops.moveText(d, 'khong-co', 1, 1)).toEqual(d);
  });

  it('các thao tác khác của biểu đồ giữ nguyên texts', () => {
    const { d, id } = one();
    expect(ops.setBackground(d, 'red').texts).toEqual(d.texts);
    expect(ops.setHeight(d, 500).texts).toEqual(d.texts);
    expect(ops.addShape(d, 'square', { x: 0, y: 0 })!.diagram.texts).toEqual(d.texts);
    expect(ops.removeObject(ops.addShape(d, 'square', { x: 0, y: 0 })!.diagram, id).texts).toBeUndefined();
  });
});

describe('hình giữ định dạng chữ qua các thao tác khác', () => {
  it('đổi chữ, màu, loại, cỡ khung, vị trí không làm mất định dạng', () => {
    const made = ops.addShape(emptyDiagram(), 'rectangle', { x: 200, y: 100 })!;
    const styled = ops.formatShape(made.diagram, made.id, { bold: true, italic: true, underline: true, ink: 'red', size: 22 });
    const keep = (d: Diagram) => {
      expect(parseDiagram(d)).not.toBeNull();
      expect(d.shapes[0]).toMatchObject({ bold: true, italic: true, underline: true, ink: 'red', size: 22 });
    };
    keep(ops.patchShape(styled, made.id, { text: 'Mới', stroke: 'blue', fill: 'green' }));
    keep(ops.setShapeKind(styled, made.id, 'circle'));
    keep(ops.resizeShape(styled, made.id, 'right', { x: 400, y: 100 }));
    keep(ops.moveShape(styled, made.id, 50, 60));
  });
});
