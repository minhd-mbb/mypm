import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';

export interface DbOptions {
  ssl?: { ca: string; rejectUnauthorized: true };
  /** `false` khi đi qua pooler chế độ transaction. */
  prepare?: boolean;
  /** Số truy vấn được gửi chưa chờ trả lời trên một kết nối (mặc định của thư viện là 100). */
  max_pipeline?: number;
}

/** Một kết nối tới PostgreSQL. Số kết nối giữ thấp để chạy được qua pooler và trên Workers. */
export function createDb(url: string, options: DbOptions = {}) {
  const sql = postgres(url, { max: 1, onnotice: () => {}, connect_timeout: 10, ...options });
  return { sql, db: drizzle(sql), close: () => sql.end({ timeout: 5 }) };
}

export type Connection = ReturnType<typeof createDb>;
export type Database = Connection['db'];
export type SqlClient = Connection['sql'];
