/** Header bảo mật, dùng chung cho bản build (thẻ meta, file `_headers`) và API trên Workers. */

// style-src cần 'unsafe-inline' vì Gantt, lịch, mindmap và Radix đặt style trực tiếp.
export const CONTENT_SECURITY_POLICY = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data:",
  "font-src 'self' data:",
  "connect-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
].join('; ');

/** Đặt khi deploy. Trên HTTP trình duyệt bỏ qua `strict-transport-security`. */
export const SECURITY_HEADERS: Record<string, string> = {
  // frame-ancestors chỉ có hiệu lực ở header, không dùng được trong thẻ meta.
  'content-security-policy': `${CONTENT_SECURITY_POLICY}; frame-ancestors 'none'`,
  'x-content-type-options': 'nosniff',
  'referrer-policy': 'strict-origin-when-cross-origin',
  'strict-transport-security': 'max-age=31536000',
  'permissions-policy': 'camera=(), microphone=(), geolocation=()',
};

/** File `_headers` của Cloudflare cho các file tĩnh. */
export const headersFile = (): string =>
  ['/*', ...Object.entries(SECURITY_HEADERS).map(([name, value]) => `  ${name}: ${value}`), ''].join('\n');
