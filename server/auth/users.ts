/** Tài khoản và mật khẩu. Băm, kiểm tra trong PostgreSQL; mật khẩu luôn đi bằng tham số. */
import { sql } from 'drizzle-orm';
import { allowedModules, type ModuleId } from '../../src/shared/domain/modules';
import type { Database } from '../db/client';
import { RuleError } from '../write/policy';
import { fitsBcrypt, normalizeUsername, passwordProblem } from './credentials';
import { revokeSessions } from './sessions';

export interface User {
  id: string;
  username: string;
  role: string;
  /** Chức năng được dùng. */
  modules: ModuleId[];
}

/** Dòng đọc từ database thành người dùng; cột đọc qua `to_json` để không phụ thuộc cách driver đọc mảng. */
export const userOf = (row: Record<string, unknown>): User => {
  const { id, username, role, blocked } = row as { id: string; username: string; role: string; blocked: string[] };
  return { id, username, role, modules: allowedModules(role, blocked) };
};

/** Hash giả cùng cost, để username không tồn tại tốn thời gian như username thật. Không phải bí mật. */
const DUMMY_HASH = '$2a$12$abcdefghijklmnopqrstuuABCDEFGHIJKLMNOPQRSTUVWXYZ01234';

export const hashOf = (password: string) => sql`extensions.crypt(${password}, extensions.gen_salt('bf', 12))`;

function checkedPassword(password: string): void {
  const problem = passwordProblem(password);
  if (problem) throw new RuleError(problem);
}

/** Tạo tài khoản duy nhất (superadmin). */
export async function createUser(db: Database, username: string, password: string): Promise<void> {
  const name = normalizeUsername(username);
  if (!name) throw new RuleError('Tên đăng nhập cần từ 3 đến 64 ký tự.');
  checkedPassword(password);
  await db.transaction(async (tx) => {
    // Hai lệnh tạo chạy cùng lúc cũng chỉ một lệnh thành công.
    await tx.execute(sql`lock table auth_app.users in exclusive mode`);
    const existing = await tx.execute(sql`select 1 from auth_app.users limit 1`);
    if (existing.length > 0) throw new RuleError('Đã có tài khoản. Dùng reset-password để đổi mật khẩu.');
    await tx.execute(sql`
      insert into auth_app.users (username, password_hash, role) values (${name}, ${hashOf(password)}, 'superadmin')`);
  });
}

/** Đổi mật khẩu và thu hồi mọi phiên của tài khoản. */
export async function resetPassword(db: Database, username: string, password: string): Promise<void> {
  checkedPassword(password);
  await db.transaction(async (tx) => {
    const [user] = await tx.execute(sql`
      update auth_app.users set password_hash = ${hashOf(password)}, updated_at = now()
      where username = ${normalizeUsername(username)}
      returning id`);
    if (!user) throw new RuleError('Không có tài khoản này.');
    await revokeSessions(tx, user.id as string, 'password');
  });
}

/** Người dùng tự đổi mật khẩu: đổi và thu hồi mọi phiên, kể cả phiên đang dùng. */
export async function changePassword(db: Database, userId: string, password: string): Promise<void> {
  checkedPassword(password);
  await db.transaction(async (tx) => {
    await tx.execute(sql`
      update auth_app.users set password_hash = ${hashOf(password)}, updated_at = now() where id = ${userId}`);
    await revokeSessions(tx, userId, 'password');
  });
}

/**
 * Người dùng đúng tên và mật khẩu; `'inactive'` khi đúng cả hai nhưng tài khoản bị khóa; sai thì `null`. Mọi
 * trường hợp đều gọi `crypt` một lần để thời gian trả lời không cho biết username có tồn tại.
 */
export async function verifyCredentials(
  db: Database,
  username: string | null,
  password: string,
): Promise<User | 'inactive' | null> {
  // Mật khẩu quá 72 byte bị bcrypt cắt bớt, nên không được đưa vào so khớp.
  const usable = username !== null && fitsBcrypt(password);
  const [row] = await db.execute(sql`
    with candidate as materialized (
      select u.id, u.username, u.role, to_json(u.blocked_modules) as blocked, u.is_active, u.password_hash,
        extensions.crypt(${usable ? password : ''}, coalesce(u.password_hash, ${DUMMY_HASH})) as computed
      from (select 1) as one
      left join auth_app.users u on u.username = ${usable ? username : null}
    )
    select id, username, role, blocked, is_active from candidate where computed = password_hash`);
  if (!row) return null;
  if (!row.is_active) return 'inactive';
  return userOf(row);
}
