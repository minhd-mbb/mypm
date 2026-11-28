import { isLocalDatabase, type Config } from '../config';

/** Chốt an toàn của giai đoạn 1: lệnh ghi chỉ chạy trên database local. */
export function assertLocalTarget(config: Config): void {
  const local = isLocalDatabase(config.databaseUrl) && isLocalDatabase(config.migrationUrl);
  if (config.target !== 'local' || !local) {
    throw new Error('Giai đoạn này chưa ghi lên Supabase: đặt DB_TARGET=local trong .env.local.');
  }
}

/** Test xóa và tạo lại bảng, nên chỉ nhận database local có tên kết thúc bằng `_test`. */
export function requireTestDatabaseUrl(env: Record<string, string | undefined>): string {
  const value = env.TEST_DATABASE_URL?.trim() ?? '';
  if (!isLocalDatabase(value) || !new URL(value).pathname.endsWith('_test')) {
    throw new Error('Biến TEST_DATABASE_URL phải trỏ tới database trên máy này có tên kết thúc bằng _test.');
  }
  return value;
}
