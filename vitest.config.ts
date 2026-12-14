import { configDefaults, defineConfig, mergeConfig } from 'vitest/config';
import viteConfig from './vite.config.ts';

export default mergeConfig(
  viteConfig,
  defineConfig({
    test: {
      environment: 'jsdom',
      setupFiles: ['./src/test/setup.ts'],
      restoreMocks: true,
      // Nhiều test dựng cả <App/> bằng jsdom; máy build của Cloudflare chậm gấp ba máy thường nên mặc định 5 giây không đủ.
      testTimeout: 30_000,
      hookTimeout: 30_000,
      // Test cần PostgreSQL chạy riêng bằng npm run test:db.
      exclude: [...configDefaults.exclude, '**/*.db.test.ts'],
    },
  }),
);
