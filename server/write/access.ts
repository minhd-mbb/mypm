/**
 * Phạm vi của người dùng trên từng mục — nơi duy nhất trả lời "mục này người này thấy, ghi được không". Superadmin
 * không cần gán nên không tốn truy vấn nào.
 */
import { sql } from 'drizzle-orm';
import { canWrite, isRole, type Role } from '../../src/modules/projects/domain/access';
import type { ItemType } from '../../src/modules/projects/domain/types';
import type { User } from '../auth/users';
import type { Database } from '../db/client';
import { RuleError } from './errors';

export const NO_RIGHT = 'Không có quyền thực hiện thao tác này.';

export interface Actor {
  id: string;
  role: Role;
}

/** Level lạ trong database được coi là thấp nhất. */
export const actorOf = (user: User): Actor => ({ id: user.id, role: isRole(user.role) ? user.role : 'viewer' });

export const requireWrite = (actor: Actor): void => {
  if (!canWrite(actor.role)) throw new RuleError(NO_RIGHT);
};

export interface Scope {
  type: ItemType;
  /** Thấy được: trong phạm vi, hoặc là Space khung của một Project được gán. */
  visible: boolean;
  /** Nằm trong Space hoặc Project được gán. */
  inside: boolean;
  /** Được gán cả Space chứa mục (hoặc chính mục là Space được gán). */
  spaceGranted: boolean;
}

const FULL = (type: ItemType): Scope => ({ type, visible: true, inside: true, spaceGranted: true });

/** Phạm vi của người không phải Superadmin trên các mục; mục không tồn tại thì không có trong kết quả. */
export async function scopesOf(db: Pick<Database, 'execute'>, actor: Actor, ids: string[]): Promise<Map<string, Scope>> {
  if (ids.length === 0) return new Map();
  const list = sql`(select value from jsonb_array_elements_text(${JSON.stringify(ids)}::text::jsonb))`;
  if (actor.role === 'superadmin') {
    const rows = await db.execute<{ id: string; type: ItemType }>(sql`select id, type from items where id in ${list}`);
    return new Map(rows.map((row) => [row.id, FULL(row.type)]));
  }
  const rows = await db.execute<{ id: string; type: ItemType; inside: boolean; space_granted: boolean; frame: boolean }>(sql`
    with recursive up as (
      select id as target, id, parent_id, type from items where id in ${list}
      union all
      select up.target, parent.id, parent.parent_id, parent.type from up join items parent on parent.id = up.parent_id
    ), reach as (
      select up.target,
        bool_or(g.item_id is not null) as inside,
        bool_or(g.item_id is not null and up.type = 'space') as space_granted
      from up left join auth_app.grants g on g.item_id = up.id and g.user_id = ${actor.id}
      group by up.target
    )
    select i.id, i.type, reach.inside, reach.space_granted,
      i.type = 'space' and exists (
        select 1 from items child join auth_app.grants g on g.item_id = child.id and g.user_id = ${actor.id}
        where child.parent_id = i.id
      ) as frame
    from reach join items i on i.id = reach.target`);
  return new Map(
    rows.map((row) => [
      row.id,
      { type: row.type, inside: row.inside, spaceGranted: row.space_granted, visible: row.inside || row.frame },
    ]),
  );
}
