/**
 * `npm run dev:worker`: chạy ứng dụng bằng bộ chạy Workers trên máy, với database **local**. Dùng để
 * thử trước khi deploy; làm việc hằng ngày vẫn dùng `npm run dev`.
 */
import { devArgs, workerDevEnv } from './cloudflare';
import { build, run, WRANGLER } from './run';

const PORT = '8790';

try {
  const env = workerDevEnv(process.env);
  build(env);
  console.log(`\nMở http://localhost:${PORT} (database local). Dừng bằng Ctrl+C.\n`);
  run([WRANGLER, ...devArgs(PORT)], env);
} catch (error) {
  console.error((error as Error).message);
  process.exitCode = 1;
}
