import { afterEach, describe, expect, it, vi } from 'vitest';
import { PASSWORD_ALPHABET, randomPassword } from './password';

afterEach(() => vi.restoreAllMocks());

describe('mật khẩu ngẫu nhiên', () => {
  it('8 ký tự chữ và số, bỏ ký tự dễ nhầm', () => {
    expect(PASSWORD_ALPHABET).toMatch(/^[A-Za-z0-9]+$/);
    expect(PASSWORD_ALPHABET).not.toMatch(/[0Oo1lI]/);
    for (let i = 0; i < 200; i++) {
      const password = randomPassword();
      expect(password).toHaveLength(8);
      expect([...password].every((char) => PASSWORD_ALPHABET.includes(char))).toBe(true);
    }
  });

  it('dùng nguồn ngẫu nhiên của trình duyệt, không dùng Math.random', () => {
    const random = vi.spyOn(Math, 'random');
    const secure = vi.spyOn(crypto, 'getRandomValues');
    randomPassword();
    expect(secure).toHaveBeenCalled();
    expect(random).not.toHaveBeenCalled();
  });
});
