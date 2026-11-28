import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig, loadEnv, type Plugin } from 'vite';

// style-src cần 'unsafe-inline' vì Gantt, lịch, mindmap và Radix đặt style trực tiếp.
// frame-ancestors không dùng được trong thẻ meta: đặt bằng header khi deploy.
const CONTENT_SECURITY_POLICY = [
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

/** Chỉ gắn CSP vào bản build; chế độ dev của Vite cần script nội tuyến. */
const contentSecurityPolicy = (): Plugin => ({
  name: 'mypm-csp',
  apply: 'build',
  transformIndexHtml: () => [
    {
      tag: 'meta',
      attrs: { 'http-equiv': 'Content-Security-Policy', content: CONTENT_SECURITY_POLICY },
      injectTo: 'head-prepend',
    },
  ],
});

// Chỉ đọc cổng của API; không biến nào khác của .env.local được đưa vào ứng dụng.
const apiPort = loadEnv('development', process.cwd(), 'API_PORT').API_PORT || '8787';
const proxy = { '/api': 'http://127.0.0.1:' + apiPort };

export default defineConfig({
  plugins: [react(), tailwindcss(), contentSecurityPolicy()],
  server: { port: 5173, proxy },
});
