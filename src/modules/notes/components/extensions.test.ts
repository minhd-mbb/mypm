/** Mọi thứ trình soạn sinh ra phải được `parseDoc` nhận, nếu không tự lưu sẽ lỗi mãi. */
import { Editor, type Content } from '@tiptap/core';
import { describe, expect, it } from 'vitest';
import { cleanDoc, parseDoc, type RichDoc } from '../domain/content';
import { EXTENSIONS } from './extensions';

function produce(content: Content, run?: (editor: Editor) => void) {
  const editor = new Editor({ extensions: EXTENSIONS, content });
  run?.(editor);
  const json = editor.getJSON();
  editor.destroy();
  return json;
}
const accepted = (json: unknown) => expect(parseDoc(json)).toEqual(json);
const types = (json: unknown) => [...JSON.stringify(json).matchAll(/"type":"(\w+)"/g)].map((match) => match[1]);

const EVERY_FORMAT = `
  <h1>Một</h1><h2>Hai</h2><h3>Ba</h3>
  <p><strong>đậm</strong> <em>nghiêng</em> <u>chân</u> <s>ngang</s> <code>mã</code> <a href="https://example.com" title="t">link</a><br>dòng</p>
  <ul><li><p>a</p><ol start="3" type="a"><li><p>b</p></li></ol></li></ul>
  <ul data-type="taskList"><li data-type="taskItem" data-checked="true"><p>xong</p></li></ul>
  <blockquote><p>trích</p></blockquote>
  <pre><code class="language-js">const x = 1;</code></pre>
  <hr>
  <table><tbody>
    <tr><th colspan="2" colwidth="120,80"><p>đầu</p></th></tr>
    <tr><td rowspan="2"><p>ô</p></td><td><p></p></td></tr>
    <tr><td><p>cuối</p></td></tr>
  </tbody></table>`;

/** Kiểu dán từ Word, Excel, trang web. */
const PASTED = `
  <html><head><style>p{color:red}</style><meta charset="utf-8"></head><body>
  <!--StartFragment-->
  <p class="MsoNormal" style="color:red;text-align:center" onclick="alert(1)">Word<o:p></o:p></p>
  <img src="https://example.com/a.png" alt="ảnh"><script>alert(1)</script><iframe src="https://example.com"></iframe>
  <p><a href="javascript:alert(1)">xấu</a> <a href="data:text/html,x">cũng xấu</a> <font face="Arial" color="red">chữ</font></p>
  <h5>cấp năm</h5>
  <table width="300" style="border-collapse:collapse"><colgroup><col width="100"></colgroup>
    <tr><td align="right" bgcolor="#ff0000">1</td><td><table><tr><td>lồng</td></tr></table></td></tr>
  </table>
  <!--EndFragment--></body></html>`;

describe('nội dung trình soạn sinh ra', () => {
  it('mọi định dạng đều được nhận', () => {
    const json = produce(EVERY_FORMAT);
    accepted(json);
    expect(types(json)).toEqual(
      expect.arrayContaining([
        'heading',
        'bold',
        'italic',
        'underline',
        'strike',
        'code',
        'link',
        'hardBreak',
        'bulletList',
        'orderedList',
        'taskList',
        'blockquote',
        'codeBlock',
        'horizontalRule',
        'tableHeader',
        'tableCell',
      ]),
    );
  });

  it('dán nội dung lạ: không ảnh, không script, không liên kết javascript hay data', () => {
    const json = produce(PASTED);
    accepted(json);
    const text = JSON.stringify(json);
    expect(types(json)).not.toContain('image');
    expect(types(json)).toContain('table');
    expect(text).not.toContain('javascript:');
    expect(text).not.toContain('data:text');
    expect(text).not.toContain('alert(1)');
  });

  it('các lệnh của thanh công cụ cho nội dung được nhận', () => {
    accepted(produce('', (e) => e.commands.insertTable({ rows: 3, cols: 3, withHeaderRow: true })));
    accepted(produce('<p>a</p>', (e) => e.commands.toggleTaskList()));
    accepted(produce('<p>a</p>', (e) => e.commands.toggleCodeBlock()));
    accepted(produce('<p>a</p>', (e) => e.commands.toggleOrderedList()));
    accepted(produce('<p>a</p>', (e) => e.chain().selectAll().setLink({ href: 'mailto:a@example.com' }).run()));
  });

  /** Thuộc tính lạ mà trình soạn giữ từ nội dung dán: bản gửi đi phải bỏ, không được làm note hết lưu được. */
  it.each([
    ['liên kết có class dài', `<p><a href="https://example.com" class="${'a '.repeat(150)}">x</a></p>`],
    ['liên kết có title là số', '<p><a href="https://example.com" title="2024">x</a></p>'],
    ['cột rộng "auto"', '<table><colgroup><col width="auto"></colgroup><tbody><tr><td><p>x</p></td></tr></tbody></table>'],
    ['danh sách số kiểu lạ', '<ol type="decimal" start="abc"><li><p>x</p></li></ol>'],
    ['ô gộp 0 dòng', '<table><tbody><tr><td rowspan="0" colspan="0"><p>x</p></td></tr></tbody></table>'],
    ['khối mã tên dài', `<pre><code class="language-${'a'.repeat(80)}">x</code></pre>`],
  ])('dán %s', (_, html) => {
    const sent = cleanDoc(produce(html) as RichDoc);
    expect(parseDoc(sent)).not.toBeNull();
    expect(JSON.stringify(sent)).toContain('"x"');
  });

  it('nội dung bình thường thì giữ nguyên', () => {
    const json = produce(EVERY_FORMAT) as RichDoc;
    expect(cleanDoc(json)).toEqual(json);
  });

  it('không đặt được liên kết javascript', () => {
    const json = produce('<p>a</p>', (e) => e.chain().selectAll().setLink({ href: 'javascript:alert(1)' }).run());
    expect(JSON.stringify(json)).not.toContain('javascript:');
  });
});
