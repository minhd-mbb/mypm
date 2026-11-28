import { configDefaults, defineConfig, mergeConfig } from 'vitest/config';
import viteConfig from './vite.config.ts';

export default mergeConfig(
  viteConfig,
  defineConfig({
    test: {
      environment: 'jsdom',
      setupFiles: ['./src/test/setup.ts'],
      restoreMocks: true,
      // Test cần PostgreSQL chạy riêng bằng npm run test:db.
      exclude: [...configDefaults.exclude, '**/*.db.test.ts'],
    },
  }),
);
