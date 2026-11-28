/** Chỉ chạy trên Node (đọc file migration); API không import file này. */
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { migrate } from 'drizzle-orm/postgres-js/migrator';
import type { Database, SqlClient } from './client';

const FOLDER = new URL('../migrations/', import.meta.url);

interface Journal {
  entries: { tag: string; when: number }[];
}

export async function runMigrations(db: Database): Promise<void> {
  await migrate(db, { migrationsFolder: fileURLToPath(FOLDER) });
}

/** Hoàn lại migration mới nhất bằng file `.down.sql`. Trả tên migration, hoặc `null` nếu không có gì. */
export async function rollbackLast(sql: SqlClient): Promise<string | null> {
  const [state] = await sql`select to_regclass('drizzle.__drizzle_migrations') is not null as found`;
  if (!state.found) return null;
  const [last] = await sql`select id, created_at from drizzle.__drizzle_migrations order by created_at desc limit 1`;
  if (!last) return null;
  const journal = JSON.parse(readFileSync(new URL('meta/_journal.json', FOLDER), 'utf8')) as Journal;
  const entry = journal.entries.find((item) => String(item.when) === String(last.created_at));
  if (!entry) throw new Error('Migration trong database không có trong thư mục server/migrations.');
  const down = readFileSync(new URL(`${entry.tag}.down.sql`, FOLDER), 'utf8');
  await sql.begin(async (tx) => {
    // File trong repo, không chứa dữ liệu người dùng; được phép gồm nhiều câu lệnh.
    await tx.unsafe(down).simple();
    await tx`delete from drizzle.__drizzle_migrations where id = ${last.id}`;
  });
  return entry.tag;
}
