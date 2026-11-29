/** Chạy API trên máy bằng Node (`npm run dev`). Production dùng điểm vào riêng cho Workers. */
import { serve } from '@hono/node-server';
import { createApp } from './app';
import { loadConfig } from './config';
import { createDb } from './db/client';
import { assertLocalTarget } from './db/guard';

try {
  const config = loadConfig(process.env);
  // Giai đoạn 1 chỉ ghi vào database local.
  assertLocalTarget(config);
  const { db } = createDb(config.databaseUrl);
  const app = createApp({
    target: config.target,
    withDb: (run) => run(db),
    origin: config.appOrigin,
    // Chạy trên máy không có proxy đáng tin nào cho biết địa chỉ thật.
    clientIp: () => 'local',
  });
  // Chỉ nghe trên máy này.
  serve({ fetch: app.fetch, port: config.apiPort, hostname: '127.0.0.1' }, ({ port }) => {
    console.log(`API: http://127.0.0.1:${port} (database ${config.target})`);
  });
} catch (error) {
  console.error((error as Error).message);
  process.exit(1);
}
