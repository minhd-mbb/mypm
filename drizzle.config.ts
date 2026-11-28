import { defineConfig } from 'drizzle-kit';

/** Chỉ dùng để sinh migration từ schema (không cần kết nối database). */
export default defineConfig({
  dialect: 'postgresql',
  schema: './server/db/schema.ts',
  out: './server/migrations',
});
