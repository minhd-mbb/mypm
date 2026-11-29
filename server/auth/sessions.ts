/** Phiên đăng nhập. Hết hạn sau 24 giờ không hoạt động, tối đa 7 ngày. */
import { sql } from 'drizzle-orm';
import type { Database } from '../db/client';
import { hashToken, newToken } from './token';
import type { User } from './users';

export const SESSION_MAX_SECONDS = 7 * 24 * 60 * 60;

const idleLimit = sql`now() - interval '24 hours'`;

/** Tạo phiên mới; trả token để đặt vào cookie. */
export async function createSession(db: Database, userId: string): Promise<string> {
  const token = newToken();
  await db.execute(sql`
    insert into auth_app.sessions (token_hash, user_id, expires_at)
    values (${await hashToken(token)}, ${userId}, now() + make_interval(secs => ${SESSION_MAX_SECONDS}))`);
  return token;
}

/** Người dùng của phiên còn hiệu lực. Một câu lệnh, kèm ghi lần hoạt động tối đa 5 phút một lần. */
export async function findSession(db: Database, token: string): Promise<User | null> {
  const [row] = await db.execute(sql`
    with found as (
      select s.token_hash, s.last_seen_at, u.id, u.username, u.role
      from auth_app.sessions s join auth_app.users u on u.id = s.user_id
      where s.token_hash = ${await hashToken(token)} and u.is_active
        and s.expires_at > now() and s.last_seen_at > ${idleLimit}
    ), touched as (
      update auth_app.sessions set last_seen_at = now()
      where token_hash in (select token_hash from found where last_seen_at < now() - interval '5 minutes')
    )
    select id, username, role from found`);
  return (row as unknown as User | undefined) ?? null;
}

export async function deleteSession(db: Database, token: string): Promise<void> {
  await db.execute(sql`delete from auth_app.sessions where token_hash = ${await hashToken(token)}`);
}

export async function purgeExpiredSessions(db: Database): Promise<void> {
  await db.execute(sql`delete from auth_app.sessions where expires_at <= now() or last_seen_at <= ${idleLimit}`);
}
