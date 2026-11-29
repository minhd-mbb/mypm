// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { fitsBcrypt, normalizeUsername, passwordProblem } from './credentials';

describe('passwordProblem', () => {
  it.each([
    ['11 ký tự', 'a'.repeat(11), false],
    ['12 ký tự', 'a'.repeat(12), true],
    ['72 byte', 'a'.repeat(72), true],
    ['73 byte', 'a'.repeat(73), false],
    ['37 chữ có dấu (74 byte)', 'ư'.repeat(37), false],
    ['12 chữ có dấu', 'ư'.repeat(12), true],
    ['11 biểu tượng (22 đơn vị UTF-16)', '😀'.repeat(11), false],
    ['có ký tự NUL', `${'a'.repeat(12)}\u0000`, false],
  ])('%s', (_, password, ok) => {
    expect(passwordProblem(password) === null).toBe(ok);
  });

  it('thông báo không chứa mật khẩu', () => {
    expect(passwordProblem('bi-mat')).not.toContain('bi-mat');
  });
});

describe('fitsBcrypt', () => {
  it('chỉ nhận tối đa 72 byte, không có NUL', () => {
    expect(fitsBcrypt('a'.repeat(72))).toBe(true);
    expect(fitsBcrypt('a'.repeat(73))).toBe(false);
    expect(fitsBcrypt('a\u0000')).toBe(false);
  });
});

describe('normalizeUsername', () => {
  it('bỏ khoảng trắng hai đầu, chuyển chữ thường', () => {
    expect(normalizeUsername('  Admin ')).toBe('admin');
  });

  it.each(['ab', '   ', 'a'.repeat(65), 'ad\u0000min'])('từ chối %j', (raw) => {
    expect(normalizeUsername(raw)).toBeNull();
  });

  it('nhận 3 và 64 ký tự', () => {
    expect(normalizeUsername('abc')).toBe('abc');
    expect(normalizeUsername('a'.repeat(64))).toBe('a'.repeat(64));
  });
});
