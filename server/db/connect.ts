/**
 * Cách nối database khi chạy trên máy. Chỉ chạy trên Node (đọc file chứng chỉ); trên Cloudflare,
 * Hyperdrive giữ chuỗi kết nối và chứng chỉ.
 */
import { readFileSync } from 'node:fs';
import type { Config } from '../config';
import type { DbOptions } from './client';

const readText = (path: string) => readFileSync(path, 'utf8');

/**
 * Supabase luôn dùng TLS có kiểm chuỗi chứng chỉ và tên máy chủ; giá trị đặt ở đây đè mọi
 * `sslmode` ghi trong chuỗi kết nối.
 */
export function connectionOptions(
  config: Config,
  purpose: 'runtime' | 'migration',
  read: (path: string) => string = readText,
): { url: string; options: DbOptions } {
  const url = purpose === 'runtime' ? config.databaseUrl : config.migrationUrl;
  if (config.target === 'local') return { url, options: {} };

  if (!config.caFile) throw new Error('Thiếu biến SUPABASE_CA_FILE trong .env.local.');
  let ca: string;
  try {
    ca = read(config.caFile);
  } catch {
    throw new Error('Không đọc được file chứng chỉ nêu trong biến SUPABASE_CA_FILE.');
  }
  if (!ca.includes('BEGIN CERTIFICATE')) {
    throw new Error('File nêu trong biến SUPABASE_CA_FILE không phải chứng chỉ dạng PEM.');
  }
  const ssl = { ca, rejectUnauthorized: true as const };
  if (purpose === 'migration') return { url, options: { ssl, prepare: true } };
  return {
    url,
    // Pooler chế độ transaction (kết nối khi chạy) không giữ được prepared statement, và bị treo khi
    // nhiều truy vấn gửi nối đuôi trên một kết nối (các request đến cùng lúc), nên gửi lần lượt.
    options: { ssl, prepare: false, max_pipeline: 1 },
  };
}
