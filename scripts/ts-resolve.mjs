/**
 * Cho Node chạy thẳng mã TypeScript của repo: import tương đối không ghi đuôi `.ts` (cách Vite và
 * TypeScript đang dùng) được thử thêm đuôi. Node tự bỏ phần khai báo kiểu.
 * Dùng: node --import ./scripts/ts-resolve.mjs <file.ts>
 */
import { registerHooks } from 'node:module';

const SUFFIXES = ['.ts', '/index.ts'];

registerHooks({
  resolve(specifier, context, nextResolve) {
    try {
      return nextResolve(specifier, context);
    } catch (error) {
      const relative = specifier.startsWith('./') || specifier.startsWith('../');
      if (!relative || error.code !== 'ERR_MODULE_NOT_FOUND') throw error;
      for (const suffix of SUFFIXES) {
        try {
          return nextResolve(specifier + suffix, context);
        } catch (next) {
          if (next.code !== 'ERR_MODULE_NOT_FOUND') throw next;
        }
      }
      throw error;
    }
  },
});
