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

/**
 * Người dùng của phiên còn hiệu lực; `'revoked'` khi phiên chưa hết hạn nhưng đã bị thu hồi hoặc tài khoản bị
 * khóa. Một câu lệnh, kèm ghi lần hoạt động tối đa 5 phút một lần.
 */
export async function findSession(db: Database, token: string): Promise<User | 'revoked' | null> {
  const [row] = await db.execute(sql`
    with found as (
      select s.token_hash, s.last_seen_at, u.id, u.username, u.role,
        s.revoked_reason is not null or not u.is_active as revoked
      from auth_app.sessions s join auth_app.users u on u.id = s.user_id
      where s.token_hash = ${await hashToken(token)}
        and s.expires_at > now() and s.last_seen_at > ${idleLimit}
    ), touched as (
      update auth_app.sessions set last_seen_at = now()
      where token_hash in (select token_hash from found where not revoked and last_seen_at < now() - interval '5 minutes')
    )
    select id, username, role, revoked from found`);
  if (!row) return null;
  if (row.revoked) return 'revoked';
  const { id, username, role } = row as unknown as User;
  return { id, username, role };
}

/** Thu hồi mọi phiên của một tài khoản. Phiên được dọn khi hết hạn như phiên thường. */
export async function revokeSessions(db: Pick<Database, 'execute'>, userId: string, reason: 'password' | 'disabled'): Promise<void> {
  await db.execute(sql`
    update auth_app.sessions set revoked_reason = ${reason} where user_id = ${userId} and revoked_reason is null`);
}

export async function deleteSession(db: Database, token: string): Promise<void> {
  await db.execute(sql`delete from auth_app.sessions where token_hash = ${await hashToken(token)}`);
}

export async function purgeExpiredSessions(db: Database): Promise<void> {
  await db.execute(sql`delete from auth_app.sessions where expires_at <= now() or last_seen_at <= ${idleLimit}`);
}
