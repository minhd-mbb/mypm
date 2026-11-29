/** Dùng cho test database: tài khoản giả và header của một phiên đã đăng nhập. */
import { sql } from 'drizzle-orm';
import { SESSION_COOKIE } from '../auth/routes';
import { createSession } from '../auth/sessions';
import { createUser } from '../auth/users';
import type { Database } from '../db/client';

export const TEST_ORIGIN = 'http://localhost:5173';
export const TEST_USER = { username: 'thu-nghiem', password: 'mat-khau-thu-nghiem-1' };

export async function signedIn(db: Database): Promise<{ cookie: string; origin: string }> {
  const find = () => db.execute(sql`select id from auth_app.users where username = ${TEST_USER.username}`);
  let [user] = await find();
  if (!user) {
    await db.execute(sql`delete from auth_app.users`);
    await createUser(db, TEST_USER.username, TEST_USER.password);
    [user] = await find();
  }
  const token = await createSession(db, user.id as string);
  return { cookie: `${SESSION_COOKIE}=${token}`, origin: TEST_ORIGIN };
}
