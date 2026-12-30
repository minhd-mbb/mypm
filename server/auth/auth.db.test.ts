import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createDb } from '../db/client';
import { requireTestDatabaseUrl } from '../db/guard';
import { runMigrations } from '../db/migrate';
import { RuleError } from '../write/policy';
import { discardAttempt, isBlocked, markSuccess, purgeOldAttempts, recordAttempt } from './attempts';
import { MODULE_IDS } from '../../src/shared/domain/modules';
import { createSession, deleteSession, findSession, purgeExpiredSessions } from './sessions';
import { createUser, resetPassword, verifyCredentials } from './users';

const connection = createDb(requireTestDatabaseUrl(process.env));
const { db, sql } = connection;
const NAME = 'thu-nghiem';
const PASSWORD = 'mat-khau-thu-nghiem-1';
const OTHER = 'mat-khau-thu-nghiem-2';
const IP = '192.0.2.1';

beforeAll(() => runMigrations(db));
beforeEach(async () => {
  await sql`truncate auth_app.users, auth_app.sessions, auth_app.login_attempts, auth_app.feedback cascade`;
});
afterAll(async () => {
  await sql`truncate auth_app.users, auth_app.sessions, auth_app.login_attempts, auth_app.feedback cascade`;
  await connection.close();
});

const create = () => createUser(db, NAME, PASSWORD);
const userId = async () => (await sql`select id from auth_app.users`)[0].id as string;
const login = async () => {
  await create();
  return createSession(db, await userId());
};
const sessionRows = async () => (await sql`select count(*)::int as n from auth_app.sessions`)[0].n as number;
const attemptRows = async () => (await sql`select count(*)::int as n from auth_app.login_attempts`)[0].n as number;

describe('tài khoản', () => {
  it('tạo rồi xác minh được; username không phân biệt hoa thường', async () => {
    await createUser(db, '  Thu-Nghiem ', PASSWORD);
    expect(await verifyCredentials(db, NAME, PASSWORD)).toEqual({ id: await userId(), username: NAME, role: 'superadmin', modules: [...MODULE_IDS] });
  });

  it.each([
    ['sai mật khẩu', NAME, OTHER],
    ['sai username', 'khong-co', PASSWORD],
    ['username không hợp lệ', null, PASSWORD],
    ['mật khẩu rỗng', NAME, ''],
    ['mật khẩu có NUL', NAME, `${PASSWORD}\u0000`],
  ])('%s thì không vào được', async (_, name, password) => {
    await create();
    expect(await verifyCredentials(db, name, password)).toBeNull();
  });

  it('database chỉ lưu hash bcrypt cost 12', async () => {
    await create();
    const [{ password_hash }] = await sql`select password_hash from auth_app.users`;
    expect(String(password_hash).startsWith('$2a$12$')).toBe(true);
    expect(password_hash).not.toContain(PASSWORD);
  });

  it('đã có tài khoản thì không tạo thêm', async () => {
    await create();
    await expect(createUser(db, 'nguoi-khac', PASSWORD)).rejects.toThrow(RuleError);
  });

  it.each([
    ['mật khẩu ngắn', NAME, 'a'.repeat(7)],
    ['username ngắn', 'ab', PASSWORD],
  ])('từ chối %s', async (_, name, password) => {
    await expect(createUser(db, name, password)).rejects.toThrow(RuleError);
    expect((await sql`select count(*)::int as n from auth_app.users`)[0].n).toBe(0);
  });

  it('mật khẩu 72 byte: thêm ký tự phía sau thì bị từ chối', async () => {
    const long = 'a'.repeat(72);
    await createUser(db, NAME, long);
    expect(await verifyCredentials(db, NAME, long)).not.toBeNull();
    expect(await verifyCredentials(db, NAME, `${long}b`)).toBeNull();
  });

  it('tài khoản bị khóa: không đăng nhập được, phiên cũ mất hiệu lực', async () => {
    const token = await login();
    await sql`update auth_app.users set is_active = false`;
    expect(await verifyCredentials(db, NAME, PASSWORD)).toBe('inactive');
    // Sai mật khẩu thì không cho biết tài khoản bị khóa.
    expect(await verifyCredentials(db, NAME, OTHER)).toBeNull();
    expect(await findSession(db, token)).toBe('revoked');
  });

  it('đổi mật khẩu: mật khẩu cũ và phiên cũ hết dùng được', async () => {
    const token = await login();
    await resetPassword(db, NAME, OTHER);
    expect(await findSession(db, token)).toBe('revoked');
    expect(await verifyCredentials(db, NAME, PASSWORD)).toBeNull();
    expect(await verifyCredentials(db, NAME, OTHER)).not.toBeNull();
  });

  it('đổi mật khẩu của tài khoản không có thì báo lỗi', async () => {
    await expect(resetPassword(db, 'khong-co', OTHER)).rejects.toThrow(RuleError);
  });
});

describe('phiên', () => {
  const seen = async () => (await sql`select now() - last_seen_at < interval '1 minute' as fresh from auth_app.sessions`)[0].fresh;

  it('token tìm được người dùng; database không chứa token; hạn 7 ngày', async () => {
    const token = await login();
    expect(await findSession(db, token)).toEqual({ id: await userId(), username: NAME, role: 'superadmin', modules: [...MODULE_IDS] });
    const [row] = await sql`select token_hash, expires_at - created_at = interval '7 days' as week from auth_app.sessions`;
    expect(row.token_hash).not.toBe(token);
    expect(row.week).toBe(true);
  });

  it('đăng xuất thì token hết dùng được', async () => {
    const token = await login();
    await deleteSession(db, token);
    expect(await findSession(db, token)).toBeNull();
    expect(await sessionRows()).toBe(0);
  });

  it('không hoạt động quá 24 giờ thì hết hạn và bị dọn', async () => {
    const token = await login();
    await sql`update auth_app.sessions set last_seen_at = now() - interval '25 hours'`;
    expect(await findSession(db, token)).toBeNull();
    await purgeExpiredSessions(db);
    expect(await sessionRows()).toBe(0);
  });

  it('quá hạn tối đa thì hết dù đang hoạt động', async () => {
    const token = await login();
    await sql`update auth_app.sessions set expires_at = now() - interval '1 second'`;
    expect(await findSession(db, token)).toBeNull();
    await purgeExpiredSessions(db);
    expect(await sessionRows()).toBe(0);
  });

  it('dọn phiên không đụng phiên còn hạn', async () => {
    await login();
    await purgeExpiredSessions(db);
    expect(await sessionRows()).toBe(1);
  });

  it('cập nhật lần hoạt động khi đã quá 5 phút', async () => {
    const token = await login();
    await sql`update auth_app.sessions set last_seen_at = now() - interval '6 minutes'`;
    await findSession(db, token);
    expect(await seen()).toBe(true);
  });

  it('chưa quá 5 phút thì không ghi', async () => {
    const token = await login();
    await sql`update auth_app.sessions set last_seen_at = now() - interval '4 minutes'`;
    await findSession(db, token);
    expect(await seen()).toBe(false);
  });
});

describe('chống dò mật khẩu', () => {
  /** `count` lần sai, lần mới nhất cách đây `ago` phút, mỗi lần cách nhau `gap` phút. */
  const failures = (count: number, { name = NAME, ip = IP, ago = 0, gap = 0 } = {}) => sql`
    insert into auth_app.login_attempts (username, ip, attempted_at)
    select ${name}, ${ip}, now() - make_interval(mins => ${ago}::int + n * ${gap}::int)
    from generate_series(0, ${count - 1}::int) as n`;
  const blocked = async (name = NAME, ip = IP) => isBlocked(db, await recordAttempt(db, name, ip), name, ip);

  it('4 lần sai chưa chặn, 5 lần sai thì chặn', async () => {
    await failures(4);
    const id = await recordAttempt(db, NAME, IP);
    expect(await isBlocked(db, id, NAME, IP)).toBe(false);
    expect(await blocked()).toBe(true);
  });

  it('lần sai mới nhất đã quá 15 phút thì thử lại được', async () => {
    await failures(5, { ago: 16 });
    expect(await blocked()).toBe(false);
  });

  it('5 lần sai rải quá 15 phút không bị chặn', async () => {
    await failures(5, { gap: 4 });
    expect(await blocked()).toBe(false);
  });

  it('IP khác không bị chặn theo username', async () => {
    await failures(5);
    expect(await blocked(NAME, '192.0.2.2')).toBe(false);
  });

  it('20 lần sai cùng IP với nhiều username thì chặn cả IP', async () => {
    for (let n = 0; n < 5; n++) await failures(4, { name: `ten-${n}` });
    expect(await blocked('ten-moi')).toBe(true);
    expect(await blocked('ten-moi', '192.0.2.2')).toBe(false);
  });

  it('lần bị chặn được bỏ đi', async () => {
    await discardAttempt(db, await recordAttempt(db, NAME, IP));
    expect(await attemptRows()).toBe(0);
  });

  it('đăng nhập đúng xóa lần sai của username và IP đó, giữ phần khác', async () => {
    await failures(4);
    await failures(2, { name: 'khac' });
    const id = await recordAttempt(db, NAME, IP);
    await markSuccess(db, id, NAME, IP);
    expect(await attemptRows()).toBe(3);
    expect((await sql`select success from auth_app.login_attempts where id = ${id}`)[0].success).toBe(true);
  });

  it('dọn bản ghi cũ hơn 30 ngày', async () => {
    await failures(1, { ago: 31 * 24 * 60 });
    await failures(1, { ago: 29 * 24 * 60 });
    await purgeOldAttempts(db);
    expect(await attemptRows()).toBe(1);
  });
});
