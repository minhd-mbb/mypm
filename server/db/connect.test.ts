// @vitest-environment node
import { describe, expect, it } from 'vitest';
import type { Config } from '../config';
import { createDb } from './client';
import { connectionOptions } from './connect';

const CA = '-----BEGIN CERTIFICATE-----\nchung-chi-gia\n-----END CERTIFICATE-----\n';
const RUN = 'postgresql://u:bi-mat@pooler.example.test:6543/postgres';
const MIGRATE = 'postgresql://u:bi-mat@pooler.example.test:5432/postgres';
const supabase: Config = {
  target: 'supabase',
  databaseUrl: RUN,
  migrationUrl: MIGRATE,
  apiPort: 8787,
  appOrigin: 'http://localhost:5173',
  caFile: 'D:/chung-chi.crt',
};
const read = () => CA;

describe('connectionOptions', () => {
  it('qua pooler transaction mỗi lúc chỉ một truy vấn trên một kết nối', async () => {
    // Gửi nối đuôi nhiều truy vấn qua pooler cổng 6543 làm treo kết nối.
    const { url, options } = connectionOptions(supabase, 'runtime', read);
    const { sql, close } = createDb(url, options);
    expect(sql.options.max_pipeline).toBe(1);
    await close();
  });

  it('Supabase: TLS luôn xác minh; kết nối chạy tắt prepared statement', () => {
    expect(connectionOptions(supabase, 'runtime', read)).toEqual({
      url: RUN,
      options: { ssl: { ca: CA, rejectUnauthorized: true }, prepare: false, max_pipeline: 1 },
    });
    expect(connectionOptions(supabase, 'migration', read)).toEqual({
      url: MIGRATE,
      options: { ssl: { ca: CA, rejectUnauthorized: true }, prepare: true },
    });
  });

  it('local: không TLS, không đọc file nào', () => {
    const local: Config = { ...supabase, target: 'local', caFile: null };
    const fail = () => {
      throw new Error('không được đọc');
    };
    expect(connectionOptions(local, 'runtime', fail)).toEqual({ url: RUN, options: {} });
  });

  it.each([
    ['thiếu biến', { ...supabase, caFile: null }, read],
    [
      'không đọc được file',
      supabase,
      () => {
        throw new Error('ENOENT bi-mat');
      },
    ],
    ['file không phải chứng chỉ', supabase, () => 'bi-mat'],
  ])('%s thì dừng, nêu tên biến, không nêu nội dung', (_, config, reader) => {
    const run = () => connectionOptions(config, 'runtime', reader);
    expect(run).toThrow('SUPABASE_CA_FILE');
    expect(run).not.toThrow(/bi-mat/);
  });

  it.each(['disable', 'require', 'prefer', 'allow'])(
    'chuỗi ghi sslmode=%s cũng không hạ được mức bảo vệ',
    async (mode) => {
      const config = { ...supabase, databaseUrl: `${RUN}?sslmode=${mode}` };
      const { url, options } = connectionOptions(config, 'runtime', read);
      // Chưa gửi truy vấn nào nên không mở kết nối.
      const { sql, close } = createDb(url, options);
      expect(sql.options.ssl).toMatchObject({ ca: CA, rejectUnauthorized: true });
      expect(sql.options.prepare).toBe(false);
      await close();
    },
  );
});
