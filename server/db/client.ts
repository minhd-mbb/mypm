import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';

/** Một kết nối tới PostgreSQL. Số kết nối giữ thấp để chạy được qua pooler và trên Workers. */
export function createDb(url: string) {
  const sql = postgres(url, { max: 1, onnotice: () => {}, connect_timeout: 10 });
  return { sql, db: drizzle(sql), close: () => sql.end({ timeout: 5 }) };
}

export type Connection = ReturnType<typeof createDb>;
export type Database = Connection['db'];
export type SqlClient = Connection['sql'];
