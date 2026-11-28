/** Test cần PostgreSQL thật: `npm run test:db` (đọc TEST_DATABASE_URL từ .env.local). */
import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['server/**/*.db.test.ts'],
    environment: 'node',
    // Các file dùng chung một database nên chạy lần lượt.
    fileParallelism: false,
  },
});
