// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { CONTENT_SECURITY_POLICY, headersFile, SECURITY_HEADERS } from './headers';

describe('header bảo mật', () => {
  it('CSP của thẻ meta chỉ cho tài nguyên cùng nguồn, script không nội tuyến', () => {
    expect(CONTENT_SECURITY_POLICY).toContain("default-src 'self'");
    expect(CONTENT_SECURITY_POLICY).toContain("script-src 'self';");
    // frame-ancestors không dùng được trong thẻ meta.
    expect(CONTENT_SECURITY_POLICY).not.toContain('frame-ancestors');
  });

  it('header khi deploy đủ theo thiết kế', () => {
    expect(SECURITY_HEADERS).toEqual({
      'content-security-policy': `${CONTENT_SECURITY_POLICY}; frame-ancestors 'none'`,
      'x-content-type-options': 'nosniff',
      'referrer-policy': 'strict-origin-when-cross-origin',
      'strict-transport-security': 'max-age=31536000',
      'permissions-policy': 'camera=(), microphone=(), geolocation=()',
    });
  });

  it('file _headers áp mọi header cho mọi đường dẫn', () => {
    const lines = headersFile().trimEnd().split('\n');
    expect(lines[0]).toBe('/*');
    expect(lines.slice(1)).toEqual(Object.entries(SECURITY_HEADERS).map(([name, value]) => `  ${name}: ${value}`));
    // Giới hạn của Cloudflare cho một dòng.
    expect(Math.max(...lines.map((line) => line.length))).toBeLessThan(2000);
  });
});
