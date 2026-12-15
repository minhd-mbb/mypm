import { Editor, type Content } from '@tiptap/core';
import { describe, expect, it } from 'vitest';
import { EXTENSIONS } from './extensions';
import { lineStarts } from './lines';

/** Chữ bắt đầu ở mỗi dòng được đánh số (tối đa 3 ký tự; dòng trống là chuỗi rỗng). */
function lines(content: Content) {
  const editor = new Editor({ extensions: EXTENSIONS, content });
  const { doc } = editor.state;
  const found = lineStarts(doc).map((pos) =>
    ['horizontalRule', 'diagram'].includes(doc.nodeAt(pos)?.type.name ?? '') ? '' : doc.textBetween(pos, Math.min(pos + 3, doc.resolve(pos).end()), '', ''),
  );
  editor.destroy();
  return found;
}

describe('dòng được đánh số', () => {
  it('mỗi đoạn, tiêu đề, mục danh sách là một dòng; đoạn dài không thêm số', () => {
    const long = 'dai '.repeat(100);
    expect(lines(`<h1>mot</h1><p>${long}</p><ul><li><p>ba_</p><ul><li><p>bon</p></li></ul></li></ul><blockquote><p>nam</p></blockquote>`)).toEqual([
      'mot', 'dai', 'ba_', 'bon', 'nam',
    ]);
  });

  it('dòng trống và xuống dòng mềm cũng được đánh số', () => {
    expect(lines('<p>mot<br>hai</p><p></p><p>bon</p>')).toEqual(['mot', 'hai', '', 'bon']);
  });

  it('khối mã đánh số theo từng dòng mã', () => {
    expect(lines('<pre><code>mot\nhai\nba_</code></pre><p>bon</p>')).toEqual(['mot', 'hai', 'ba_', 'bon']);
  });

  it('bảng đánh số theo hàng, ô nhiều đoạn không thêm số', () => {
    const table = '<table><tbody><tr><td><p>mot</p><p>x</p></td><td><p>y</p></td></tr><tr><td><p>hai</p></td><td><p>z</p></td></tr></tbody></table>';
    expect(lines(`${table}<p>ba_</p>`)).toEqual(['mot', 'hai', 'ba_']);
  });

  it('khối biểu đồ là một dòng', () => {
    const data = JSON.stringify({ height: 360, shapes: [], links: [], lines: [] });
    expect(lines(`<p>mot</p><div data-diagram='${data}'></div><p>ba_</p>`)).toEqual(['mot', '', 'ba_']);
  });

  it('đường kẻ ngang là một dòng', () => {
    expect(lines('<p>mot</p><hr><p>ba_</p>')).toEqual(['mot', '', 'ba_']);
  });
});
