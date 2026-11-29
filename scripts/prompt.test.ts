// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { askLine, typed } from './prompt';

describe('gõ mật khẩu ẩn', () => {
  it('thêm chữ, gồm chữ có dấu và biểu tượng', () => {
    expect(typed('mật', ' khẩu 😀')).toEqual({ value: 'mật khẩu 😀', done: null });
  });

  it.each(['\x7f', '\b'])('phím xóa %j bỏ đúng một ký tự', (key) => {
    expect(typed('a😀', key).value).toBe('a');
    expect(typed('', key).value).toBe('');
  });

  it.each(['\r', '\n'])('Enter %j kết thúc, bỏ phần sau', (key) => {
    expect(typed('a', `b${key}c`)).toEqual({ value: 'ab', done: 'enter' });
  });

  it('Ctrl+C hủy', () => {
    expect(typed('a', '\x03').done).toBe('cancel');
  });

  it.each(['\x1b[D', '\x1b[3~', '\t', '\x1b'])('phím điều khiển %j bị bỏ qua', (key) => {
    expect(typed('a', key)).toEqual({ value: 'a', done: null });
  });
});

describe('hỏi trong cửa sổ lệnh', () => {
  it('không phải cửa sổ lệnh thì dừng, không tự coi là đồng ý', async () => {
    await expect(askLine('Hỏi: ')).rejects.toThrow('cửa sổ lệnh');
  });
});
