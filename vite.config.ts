import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig, loadEnv, type Plugin } from 'vite';
import { CONTENT_SECURITY_POLICY, headersFile } from './server/headers.ts';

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

/** File `_headers` đi cùng bản build, Cloudflare đọc khi phục vụ file tĩnh. */
const securityHeadersFile = (): Plugin => ({
  name: 'mypm-headers',
  apply: 'build',
  generateBundle() {
    this.emitFile({ type: 'asset', fileName: '_headers', source: headersFile() });
  },
});

// Chỉ đọc cổng của API; không biến nào khác của .env.local được đưa vào ứng dụng.
const apiPort = loadEnv('development', process.cwd(), 'API_PORT').API_PORT || '8787';
const proxy = { '/api': 'http://127.0.0.1:' + apiPort };

export default defineConfig({
  plugins: [react(), tailwindcss(), contentSecurityPolicy(), securityHeadersFile()],
  server: { port: 5173, proxy },
});
