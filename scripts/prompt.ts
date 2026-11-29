/** Hỏi người dùng trong cửa sổ lệnh. */
import { createInterface } from 'node:readline/promises';

const NOT_A_TERMINAL = 'Chạy lệnh này trực tiếp trong cửa sổ lệnh.';

/** Hỏi một dòng chữ. Không phải cửa sổ lệnh thì lỗi, không tự coi là đã trả lời. */
export async function askLine(question: string): Promise<string> {
  if (!process.stdin.isTTY) throw new Error(NOT_A_TERMINAL);
  const reader = createInterface({ input: process.stdin, output: process.stdout });
  try {
    return await reader.question(question);
  } finally {
    reader.close();
  }
}

export interface Typed {
  value: string;
  done: 'enter' | 'cancel' | null;
}

/** Phím mũi tên, Home, Delete… gửi chuỗi bắt đầu bằng ESC. */
const ESCAPE_SEQUENCE = /\x1b(\[[0-9;]*[A-Za-z~]|O[A-Za-z])?/g;

/** Chữ đang gõ sau khi nhận thêm một đoạn phím. */
export function typed(value: string, chunk: string): Typed {
  const chars = [...value];
  for (const key of chunk.replace(ESCAPE_SEQUENCE, '')) {
    if (key === '\r' || key === '\n') return { value: chars.join(''), done: 'enter' };
    if (key === '\x03') return { value: '', done: 'cancel' };
    if (key === '\x7f' || key === '\b') chars.pop();
    else if (key >= ' ') chars.push(key);
  }
  return { value: chars.join(''), done: null };
}

/** Hỏi mà không hiện chữ gõ vào (dùng cho mật khẩu). */
export function askHidden(question: string): Promise<string> {
  const { stdin, stdout } = process;
  if (!stdin.isTTY) return Promise.reject(new Error(NOT_A_TERMINAL));
  stdout.write(question);
  stdin.setRawMode(true);
  stdin.setEncoding('utf8');
  stdin.resume();
  return new Promise((resolve, reject) => {
    let value = '';
    const read = (chunk: string) => {
      const result = typed(value, chunk);
      value = result.value;
      if (!result.done) return;
      stdin.off('data', read);
      stdin.setRawMode(false);
      stdin.pause();
      stdout.write('\n');
      if (result.done === 'enter') resolve(value);
      else reject(new Error('Đã hủy.'));
    };
    stdin.on('data', read);
  });
}
