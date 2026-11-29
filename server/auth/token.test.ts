// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { hashToken, isToken, newToken } from './token';

describe('token phiên', () => {
  it('32 byte ngẫu nhiên dạng base64url, không trùng', () => {
    const tokens = Array.from({ length: 100 }, newToken);
    expect(new Set(tokens).size).toBe(100);
    expect(tokens.every((token) => /^[A-Za-z0-9_-]{43}$/.test(token) && isToken(token))).toBe(true);
  });

  it.each([undefined, null, 1, '', 'a'.repeat(42), 'a'.repeat(44), `${'a'.repeat(42)}=`])('từ chối %j', (value) => {
    expect(isToken(value)).toBe(false);
  });

  it('băm SHA-256 dạng hex', async () => {
    expect(await hashToken('abc')).toBe('ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
  });
});
