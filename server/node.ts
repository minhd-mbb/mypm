/** Chạy API trên máy bằng Node (`npm run dev`). Production dùng điểm vào riêng cho Workers. */
import { serve } from '@hono/node-server';
import { createApp } from './app';
import { loadConfig } from './config';
import { createDb } from './db/client';
import { connectionOptions } from './db/connect';
import { authorize } from './db/guard';

try {
  const config = loadConfig(process.env);
  // Chạy API không phải lệnh cần xác nhận; chốt này chặn cấu hình sai.
  await authorize(config, 'serve', () => Promise.reject(new Error('Không hỏi khi chạy API.')));
  const { url, options } = connectionOptions(config, 'runtime');
  const { db } = createDb(url, options);
  const app = createApp({
    target: config.target,
    withDb: (run) => run(db),
    origin: config.appOrigin,
    // Chạy trên máy không có proxy đáng tin nào cho biết địa chỉ thật.
    clientIp: () => 'local',
  });
  // Chỉ nghe trên máy này.
  serve({ fetch: app.fetch, port: config.apiPort, hostname: '127.0.0.1' }, ({ port }) => {
    const note = config.target === 'supabase' ? ' — dữ liệu production' : '';
    console.log(`API: http://127.0.0.1:${port} (database ${config.target}${note})`);
  });
} catch (error) {
  console.error((error as Error).message);
  process.exit(1);
}
