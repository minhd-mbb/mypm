/**
 * Chống dò mật khẩu. Lần thử được ghi (đang tính là sai) bằng một lệnh riêng rồi mới đếm các lần
 * khác, để request song song không lọt.
 */
import { sql } from 'drizzle-orm';
import type { Database } from '../db/client';

const USER_IP_LIMIT = 5;
const IP_LIMIT = 20;
const WINDOW = sql`interval '15 minutes'`;

export async function recordAttempt(db: Database, username: string, ip: string): Promise<number> {
  const [row] = await db.execute(sql`
    insert into auth_app.login_attempts (username, ip) values (${username}, ${ip}) returning id`);
  return Number(row.id);
}

/**
 * Bị chặn khi `limit` lần sai gần nhất (không tính lần đang xét) nằm trong 15 phút và lần mới nhất
 * cách đây chưa tới 15 phút.
 */
export async function isBlocked(db: Database, id: number, username: string, ip: string): Promise<boolean> {
  const tooMany = (where: ReturnType<typeof sql>, limit: number) => sql`exists (
    select 1 from (
      select attempted_at from auth_app.login_attempts
      where ${where} and not success and id <> ${id}
      order by attempted_at desc limit ${limit}
    ) recent
    having count(*) = ${limit}
      and max(attempted_at) - min(attempted_at) <= ${WINDOW}
      and max(attempted_at) > now() - ${WINDOW}
  )`;
  const [row] = await db.execute(sql`
    select ${tooMany(sql`username = ${username} and ip = ${ip}`, USER_IP_LIMIT)}
      or ${tooMany(sql`ip = ${ip}`, IP_LIMIT)} as blocked`);
  return row.blocked === true;
}

/** Lần bị chặn không được tính, để thời gian chặn không kéo dài mãi. */
export async function discardAttempt(db: Database, id: number): Promise<void> {
  await db.execute(sql`delete from auth_app.login_attempts where id = ${id}`);
}

export async function markSuccess(db: Database, id: number, username: string, ip: string): Promise<void> {
  await db.execute(sql`
    delete from auth_app.login_attempts where username = ${username} and ip = ${ip} and not success and id <> ${id}`);
  await db.execute(sql`update auth_app.login_attempts set success = true where id = ${id}`);
}

export async function purgeOldAttempts(db: Database): Promise<void> {
  await db.execute(sql`delete from auth_app.login_attempts where attempted_at < now() - interval '30 days'`);
}
