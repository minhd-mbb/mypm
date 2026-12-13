import { sql, type SQL } from 'drizzle-orm';
import type { Database } from '../db/client';
import type { Actor } from '../write/access';

const FIELDS = sql`
  jsonb_build_object(
    'uid', uid, 'id', id, 'type', type, 'parentId', parent_id, 'name', name,
    'description', description, 'status', status, 'rank', sort_order
  ) || jsonb_strip_nulls(jsonb_build_object(
    'start', start_date, 'end', end_date,
    'urgent', nullif(urgent, false), 'progress', nullif(progress, 0), 'assignee', nullif(assignee, ''),
    'predecessorId', predecessor_id,
    'code', code, 'no', no, 'lastChildNo', last_child_no
  ))`;

/**
 * Space khung (chỉ được gán Project bên trong): chỉ tên và key. Ngày, trạng thái là giá trị giả cho đủ dạng,
 * giao diện tính lại từ Project con.
 */
const FRAME = sql`
  jsonb_build_object(
    'uid', uid, 'id', id, 'type', type, 'parentId', null, 'name', name, 'code', code,
    'description', '', 'status', 'todo', 'frame', true, 'rank', sort_order
  )`;

const aggregate = (object: SQL) => sql`coalesce(json_agg(${object} order by sort_order, uid), '[]')::text as items`;

/** Phạm vi được gán: cả nhánh của Space, Project được gán, và Space khung của Project được gán lẻ. */
const visibleTo = (userId: string) => sql`
  with recursive inside as (
    select item_id as id from auth_app.grants where user_id = ${userId}
    union
    select child.id from items child join inside on child.parent_id = inside.id
  ), frame as (
    select distinct i.parent_id as id
    from auth_app.grants g join items i on i.id = g.item_id
    where g.user_id = ${userId} and i.type = 'project' and i.parent_id not in (select id from inside)
  )
  select ${aggregate(sql`case when id in (select id from frame) then ${FRAME} else ${FIELDS} end`)}
  from items
  where id in (select id from inside union all select id from frame)`;

/**
 * Các mục người này được thấy, dưới dạng chuỗi JSON do PostgreSQL đóng gói, để Worker chuyển nguyên chuỗi (đọc theo
 * từng dòng rồi đóng gói lại vượt giới hạn CPU, xem kết quả đo giai đoạn 0).
 * Trường tùy chọn không có giá trị thì vắng, đúng kiểu `Item`; `parentId` luôn có.
 */
export async function readItemsJson(db: Database, actor: Actor): Promise<string> {
  const query = actor.role === 'superadmin' ? sql`select ${aggregate(FIELDS)} from items` : visibleTo(actor.id);
  const [row] = await db.execute<{ items: string }>(query);
  return row.items;
}
