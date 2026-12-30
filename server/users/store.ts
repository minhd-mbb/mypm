/** Quản lý user (chỉ Superadmin gọi tới). Mọi giá trị đi bằng tham số; không bao giờ đọc hash ra ngoài. */
import { sql } from 'drizzle-orm';
import type { Role } from '../../src/modules/projects/domain/access';
import { MODULE_IDS, type ModuleId } from '../../src/shared/domain/modules';
import { revokeSessions } from '../auth/sessions';
import { newToken } from '../auth/token';
import { hashOf } from '../auth/users';
import type { Database } from '../db/client';
import { RuleError } from '../write/errors';
import type { Transaction } from '../write/policy';

export interface ManagedUser {
  id: string;
  username: string;
  role: Role;
  active: boolean;
}

export type UserInput = Omit<ManagedUser, 'id'>;

/** Space, Project để chọn khi phân quyền. */
export interface Container {
  id: string;
  type: 'space' | 'project';
  parentId: string | null;
  name: string;
  code: string;
}

const NO_USER = 'Không có user này.';
const TAKEN = 'Tên đăng nhập đã được dùng.';
const LAST_BOSS = 'Cần còn ít nhất một Superadmin đang hoạt động.';
const SELF_CHANGE = 'Không tự đổi level hoặc khóa tài khoản của chính bạn.';
const SELF_DELETE = 'Không tự xóa tài khoản của chính bạn.';
const BAD_GRANT = 'Chỉ gán được Space hoặc Project đang có.';

const UNIQUE_VIOLATION = '23505';

const unique = async <T>(run: () => Promise<T>): Promise<T> => {
  try {
    return await run();
  } catch (error) {
    const { code, cause } = error as { code?: string; cause?: { code?: string } };
    if ((cause?.code ?? code) === UNIQUE_VIOLATION) throw new RuleError(TAKEN);
    throw error;
  }
};

export async function listUsers(db: Database): Promise<ManagedUser[]> {
  const rows = await db.execute(sql`select id, username, role, is_active as active from auth_app.users order by username`);
  return [...rows] as unknown as ManagedUser[];
}

/** Mật khẩu khởi đầu là chuỗi ngẫu nhiên không ai biết: phải cấp lại mới đăng nhập được. */
export async function addUser(db: Database, input: UserInput): Promise<ManagedUser> {
  return unique(async () => {
    const [row] = await db.execute(sql`
      insert into auth_app.users (username, password_hash, role, is_active)
      values (${input.username}, ${hashOf(newToken())}, ${input.role}, ${input.active})
      returning id, username, role, is_active as active`);
    return row as unknown as ManagedUser;
  });
}

/**
 * Khóa bảng để hai lệnh cùng lúc không làm mất Superadmin cuối. Người gọi phải vẫn còn là Superadmin hoạt động tại
 * thời điểm ghi.
 */
async function asBoss<T>(db: Database, actorId: string, run: (tx: Transaction) => Promise<T>): Promise<T> {
  return db.transaction(async (tx) => {
    await tx.execute(sql`lock table auth_app.users in exclusive mode`);
    const still = await tx.execute(sql`
      select 1 from auth_app.users where id = ${actorId} and role = 'superadmin' and is_active`);
    if (still.length === 0) throw new RuleError(LAST_BOSS);
    return run(tx);
  });
}

async function findUser(tx: Pick<Database, 'execute'>, id: string): Promise<ManagedUser> {
  const [row] = await tx.execute(sql`select id, username, role, is_active as active from auth_app.users where id = ${id}`);
  if (!row) throw new RuleError(NO_USER);
  return row as unknown as ManagedUser;
}

export async function updateUser(db: Database, actorId: string, id: string, input: UserInput): Promise<ManagedUser> {
  return unique(() =>
    asBoss(db, actorId, async (tx) => {
      const before = await findUser(tx, id);
      // Người gọi vẫn là Superadmin hoạt động và không đổi được chính mình, nên luôn còn ít nhất một người.
      if (id === actorId && (input.role !== before.role || input.active !== before.active)) throw new RuleError(SELF_CHANGE);
      await tx.execute(sql`
        update auth_app.users
        set username = ${input.username}, role = ${input.role}, is_active = ${input.active}, updated_at = now()
        where id = ${id}`);
      if (!input.active) await revokeSessions(tx, id, 'disabled');
      return { id, ...input };
    }),
  );
}

export async function removeUser(db: Database, actorId: string, id: string): Promise<void> {
  if (id === actorId) throw new RuleError(SELF_DELETE);
  await asBoss(db, actorId, async (tx) => {
    await findUser(tx, id);
    await tx.execute(sql`delete from auth_app.users where id = ${id}`);
  });
}

export async function listContainers(db: Database): Promise<Container[]> {
  const rows = await db.execute(sql`
    select id, type, parent_id as "parentId", name, code from items
    where type in ('space', 'project') order by sort_order, uid`);
  return [...rows] as unknown as Container[];
}

/** Quyền đang lưu của một user: Space, Project được gán và chức năng được dùng. */
export async function readAccess(db: Database, id: string): Promise<{ itemIds: string[]; modules: ModuleId[] }> {
  const [user] = await db.execute(sql`
    select to_json(blocked_modules) as blocked from auth_app.users where id = ${id}`);
  if (!user) throw new RuleError(NO_USER);
  const rows = await db.execute(sql`select item_id from auth_app.grants where user_id = ${id} order by item_id`);
  const blocked = user.blocked as string[];
  return { itemIds: rows.map((row) => row.item_id as string), modules: MODULE_IDS.filter((one) => !blocked.includes(one)) };
}

/** Thay toàn bộ quyền của một user trong một transaction; có mã không hợp lệ thì không đổi gì. */
export async function writeAccess(db: Database, id: string, itemIds: string[], modules: readonly ModuleId[]): Promise<void> {
  const wanted = [...new Set(itemIds)];
  const blocked = MODULE_IDS.filter((one) => !modules.includes(one));
  await db.transaction(async (tx) => {
    await findUser(tx, id);
    await tx.execute(sql`
      update auth_app.users
      set blocked_modules = array(select jsonb_array_elements_text(${JSON.stringify(blocked)}::text::jsonb)), updated_at = now()
      where id = ${id}`);
    await tx.execute(sql`delete from auth_app.grants where user_id = ${id}`);
    if (wanted.length === 0) return;
    const added = await tx.execute(sql`
      insert into auth_app.grants (user_id, item_id)
      select ${id}, id from items
      where type in ('space', 'project')
        and id in (select value from jsonb_array_elements_text(${JSON.stringify(wanted)}::text::jsonb))
      returning item_id`);
    if (added.length !== wanted.length) throw new RuleError(BAD_GRANT);
  });
}

export async function setPassword(db: Database, id: string, password: string): Promise<void> {
  await db.transaction(async (tx) => {
    const [row] = await tx.execute(sql`
      update auth_app.users set password_hash = ${hashOf(password)}, updated_at = now() where id = ${id} returning id`);
    if (!row) throw new RuleError(NO_USER);
    await revokeSessions(tx, id, 'password');
  });
}
