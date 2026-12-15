import { describe, expect, it } from 'vitest';
import { cleanDoc, contentBytes, EMPTY_DOC, isSafeHref, MAX_NESTING, parseDoc, type RichDoc, type RichNode } from './content';
import { emptyDiagram } from './diagram';
import { isFolderName, isTitle } from './types';

const text = (value: string, marks?: RichNode['marks']): RichNode => ({ type: 'text', text: value, ...(marks ? { marks } : {}) });
const p = (...content: RichNode[]): RichNode => ({ type: 'paragraph', ...(content.length ? { content } : {}) });
const doc = (...content: RichNode[]) => ({ type: 'doc', content });
const cell = (type: 'tableCell' | 'tableHeader', attrs = { colspan: 1, rowspan: 1, colwidth: null as number[] | null }) => ({
  type,
  attrs,
  content: [p(text('ô'))],
});
const link = (href: unknown) => ({ type: 'link', attrs: { href, target: '_blank', rel: 'noopener', class: null, title: null } });

/** Một tài liệu có đủ mọi loại khối và định dạng. */
const full = doc(
  { type: 'heading', attrs: { level: 2 }, content: [text('Tiêu đề')] },
  p(
    text('đậm', [{ type: 'bold' }, { type: 'italic' }, { type: 'underline' }, { type: 'strike' }]),
    { type: 'hardBreak' },
    text('mã', [{ type: 'code' }]),
    text('liên kết', [link('https://example.com')]),
  ),
  p(),
  { type: 'bulletList', content: [{ type: 'listItem', content: [p(text('một'))] }] },
  { type: 'orderedList', attrs: { start: 3, type: null }, content: [{ type: 'listItem', content: [p(text('ba'))] }] },
  { type: 'taskList', content: [{ type: 'taskItem', attrs: { checked: true }, content: [p(text('xong'))] }] },
  { type: 'blockquote', content: [p(text('trích'))] },
  { type: 'codeBlock', attrs: { language: null }, content: [text('const a = 1;\n')] },
  { type: 'horizontalRule' },
  {
    type: 'table',
    content: [
      { type: 'tableRow', content: [cell('tableHeader'), cell('tableHeader', { colspan: 1, rowspan: 1, colwidth: [120] })] },
      { type: 'tableRow', content: [cell('tableCell', { colspan: 2, rowspan: 1, colwidth: null })] },
    ],
  },
);

/** `depth` cấp trích dẫn lồng nhau. */
const nested = (depth: number) => {
  let node: RichNode = p(text('đáy'));
  for (let i = 0; i < depth; i++) node = { type: 'blockquote', content: [node] };
  return doc(node);
};

describe('độ rộng cột lẻ', () => {
  it('kéo cột của ô gộp cho số lẻ: vẫn nhận', () => {
    const cell = { type: 'tableCell', attrs: { colspan: 2, rowspan: 1, colwidth: [150.5, 150.5] }, content: [{ type: 'paragraph' }] };
    const doc = { type: 'doc', content: [{ type: 'table', content: [{ type: 'tableRow', content: [cell] }] }] };
    expect(parseDoc(doc)).not.toBeNull();
  });
});

describe('parseDoc', () => {
  it('nhận tài liệu đủ định dạng và giữ nguyên', () => {
    expect(parseDoc(full)).toEqual(full);
    expect(parseDoc(EMPTY_DOC)).toEqual(EMPTY_DOC);
    expect(parseDoc(nested(MAX_NESTING - 4))).not.toBeNull();
  });

  it.each([
    ['không phải object', 'doc'],
    ['gốc không phải doc', p(text('a'))],
    ['khối ảnh', doc({ type: 'image', attrs: { src: 'data:image/png;base64,x' } })],
    ['liên kết javascript:', doc(p(text('a', [link('javascript:alert(1)')])))],
    ['liên kết data:', doc(p(text('a', [link('data:text/html,x')])))],
    ['định dạng lạ', doc(p(text('a', [{ type: 'textStyle' }])))],
    ['thuộc tính lạ', doc({ type: 'paragraph', attrs: { onclick: 'x()' } })],
    ['trường lạ', doc({ type: 'paragraph', html: '<b>x</b>' } as RichNode)],
    ['listItem nằm thẳng trong doc', doc({ type: 'listItem', content: [p()] })],
    ['chữ nằm thẳng trong doc', doc(text('a'))],
    ['bảng không có dòng là ô', doc({ type: 'table', content: [p()] })],
    ['chữ rỗng', doc(p(text('')))],
    ['chữ có NUL', doc(p(text('a\u0000')))],
    ['cấp tiêu đề 4', doc({ type: 'heading', attrs: { level: 4 } })],
    ['colspan không phải số', doc({ type: 'table', content: [{ type: 'tableRow', content: [cell('tableCell', { colspan: '2' as unknown as number, rowspan: 1, colwidth: null })] }] })],
    ['lồng quá sâu', nested(MAX_NESTING + 1)],
    ['loại là __proto__', doc({ type: '__proto__' })],
    ['loại là constructor', doc(p({ type: 'constructor' }))],
  ])('từ chối %s', (_, value) => {
    expect(parseDoc(value)).toBeNull();
  });

  it('liên kết chỉ nhận http, https, mailto', () => {
    expect(['https://a.vn', 'http://a.vn', 'mailto:a@example.com'].every(isSafeHref)).toBe(true);
    expect(['javascript:x', ' JAVASCRIPT:x', 'data:x', 'file:///c', '/duong-dan', '', null].some(isSafeHref)).toBe(false);
  });

  it('dung lượng tính theo byte UTF-8', () => {
    expect(contentBytes(doc(p(text('ă'))) as never) - contentBytes(doc(p(text('a'))) as never)).toBe(1);
  });
});

describe('khối biểu đồ', () => {
  const diagram = (data: unknown = emptyDiagram()): RichNode => ({ type: 'diagram', attrs: { data } });
  const inCell = { type: 'table', content: [{ type: 'tableRow', content: [{ type: 'tableCell', content: [diagram()] }] }] };

  it('nhận ở cấp ngoài cùng', () => {
    expect(parseDoc(doc(p(), diagram(), p()))).not.toBeNull();
  });

  it.each([
    ['trong ô bảng', doc(inCell)],
    ['trong mục danh sách', doc({ type: 'bulletList', content: [{ type: 'listItem', content: [diagram()] }] })],
    ['trong trích dẫn', doc({ type: 'blockquote', content: [diagram()] })],
    ['thiếu data', doc({ type: 'diagram' })],
    ['attrs trống', doc({ type: 'diagram', attrs: {} })],
    ['data sai', doc(diagram({ height: 1 }))],
    ['có khối con', doc({ ...diagram(), content: [p()] })],
  ])('từ chối biểu đồ %s', (_, value) => {
    expect(parseDoc(value)).toBeNull();
  });

  it('cleanDoc giữ nguyên data sai, để không lặng lẽ lưu thành khối rỗng', () => {
    const bad = doc(diagram({ height: 360, shapes: 'x' })) as RichDoc;
    expect(cleanDoc(bad)).toEqual(bad);
    expect(parseDoc(cleanDoc(bad))).toBeNull();
  });
});

describe('tên folder và tiêu đề note', () => {
  it('tên folder không được trống, tiêu đề được trống; không quá độ dài, không có NUL', () => {
    expect([isFolderName('Họp'), isFolderName('  '), isFolderName('a'.repeat(101))]).toEqual([true, false, false]);
    expect([isTitle(''), isTitle('a'.repeat(200)), isTitle('a'.repeat(201)), isTitle('a\u0000'), isTitle(1)]).toEqual([
      true,
      true,
      false,
      false,
      false,
    ]);
  });
});
