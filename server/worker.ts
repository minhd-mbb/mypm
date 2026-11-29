/**
 * Điểm vào trên Cloudflare Workers. Chỉ phục vụ `/api/*`; file tĩnh do Cloudflare trả trực tiếp.
 * Chuỗi kết nối và chứng chỉ nằm trong cấu hình Hyperdrive.
 */
import { createApp } from './app';
import { readOrigin, type DbTarget } from './config';
import { createDb, type Connection } from './db/client';
import { SECURITY_HEADERS } from './headers';
import { logError } from './log';

export interface Env {
  HYPERDRIVE?: { connectionString: string };
  /** Địa chỉ web công khai, nạp bằng `wrangler secret put APP_ORIGIN`. */
  APP_ORIGIN?: string;
  /** Tên database hiển thị ở đáy ứng dụng; mặc định `supabase`. */
  DB_TARGET?: string;
}

interface Context {
  waitUntil: (promise: Promise<unknown>) => void;
}

/** Cloudflare tự đặt header này; header do người gọi gửi lên không thay được nó. */
export const clientIp = (request: Request): string => request.headers.get('cf-connecting-ip') ?? 'unknown';

function secured(response: Response): Response {
  const result = new Response(response.body, response);
  for (const [name, value] of Object.entries(SECURITY_HEADERS)) result.headers.set(name, value);
  return result;
}

function settings(env: Env) {
  if (!env.HYPERDRIVE?.connectionString) throw new Error('Thiếu binding HYPERDRIVE trong cấu hình Workers.');
  return { connectionString: env.HYPERDRIVE.connectionString, origin: readOrigin(env.APP_ORIGIN) };
}

export default {
  async fetch(request: Request, env: Env, context: Context): Promise<Response> {
    let config: ReturnType<typeof settings>;
    try {
      config = settings(env);
    } catch (error) {
      // Thiếu cấu hình thì không chạy với giá trị đoán.
      logError('config', error);
      return secured(Response.json({ error: 'Máy chủ chưa được cấu hình.' }, { status: 500 }));
    }

    // Mỗi request một kết nối, chỉ mở khi cần; Hyperdrive giữ pool tới database.
    let connection: Connection | undefined;
    const target: DbTarget = env.DB_TARGET === 'local' ? 'local' : 'supabase';
    const app = createApp({
      target,
      // Gửi lần lượt từng truy vấn: gửi nối đuôi đã làm treo kết nối qua pooler.
      withDb: (run) => run((connection ??= createDb(config.connectionString, { max_pipeline: 1 })).db),
      origin: config.origin,
      clientIp,
    });
    try {
      return secured(await app.fetch(request));
    } finally {
      if (connection) context.waitUntil(connection.close());
    }
  },
};
