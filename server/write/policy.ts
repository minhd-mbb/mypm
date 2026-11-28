/**
 * CHÍNH SÁCH GHI DỮ LIỆU phía API — nơi duy nhất quyết định xử lý xung đột.
 * Tài liệu: docs/DATA_WRITE_POLICY.md.
 *
 * Hiện tại: **ai lưu sau thì thắng**, theo từng trường được gửi; không so phiên bản, không báo.
 *
 * Khi nâng cấp (ví dụ lên gói trả phí): thêm cột phiên bản cho `items`, gửi phiên bản kèm mỗi thay
 * đổi, thêm điều kiện so phiên bản vào `writePatches` và `writeMove`, và trả 409 khi bản gửi đã cũ.
 */
import { sql } from 'drizzle-orm';
import type { Moved, PatchFields } from '../../src/modules/projects/domain/changes';
import { parentTypeOf, type ItemType } from '../../src/modules/projects/domain/types';
import type { Database } from '../db/client';

export type Transaction = Parameters<Parameters<Database['transaction']>[0]>[0];

/** Thay đổi trái quy tắc (mục không tồn tại, sai cấp cha…): cả gói bị từ chối. */
export class RuleError extends Error {}

export interface Patch {
  id: string;
  fields: PatchFields;
}

/** Ghi nhiều mục bằng một câu lệnh; chỉ trường được gửi lên bị ghi đè. Mỗi `id` xuất hiện một lần. */
export async function writePatches(tx: Transaction, patches: Patch[]): Promise<void> {
  const updated = await tx.execute(sql`
    update items set
      name = case when c.fields ? 'name' then c.fields ->> 'name' else items.name end,
      description = case when c.fields ? 'description' then c.fields ->> 'description' else items.description end,
      status = case when c.fields ? 'status' then c.fields ->> 'status' else items.status end,
      urgent = case when c.fields ? 'urgent' then (c.fields ->> 'urgent')::boolean else items.urgent end,
      start_date = case when c.fields ? 'start' then (c.fields ->> 'start')::date else items.start_date end,
      end_date = case when c.fields ? 'end' then (c.fields ->> 'end')::date else items.end_date end,
      updated_at = now()
    from jsonb_to_recordset(${JSON.stringify(patches)}::text::jsonb) as c(id text, fields jsonb)
    where items.id = c.id
    returning items.id`);
  if (updated.length !== patches.length) throw new RuleError('Có mục không tồn tại.');
}

type Row = { id: string; type: ItemType; parent_id: string | null; no: number | null; last_child_no: number | null };

/** Khóa dòng tới hết transaction để hai lượt chuyển cùng lúc không nhận trùng số. */
async function lock(tx: Transaction, id: string): Promise<Row | undefined> {
  const [row] = await tx.execute<Row>(
    sql`select id, type, parent_id, no, last_child_no from items where id = ${id} for update`,
  );
  return row;
}

/** Chuyển mục sang cha đúng cấp, cấp số mới ở cha đó và đưa mục xuống cuối. */
export async function writeMove(tx: Transaction, id: string, parentId: string): Promise<Moved> {
  const item = await lock(tx, id);
  const parent = await lock(tx, parentId);
  if (!item || !parent || parentTypeOf(item.type) !== parent.type) {
    throw new RuleError('Không chuyển được mục sang cha này.');
  }
  if (item.parent_id === parent.id) return { id, no: item.no };

  let no: number | null = null;
  if (item.no !== null) {
    const [{ used }] = await tx.execute<{ used: number }>(
      sql`select coalesce(max(no), 0) as used from items where parent_id = ${parent.id}`,
    );
    no = Math.max(parent.last_child_no ?? 0, used) + 1;
    await tx.execute(sql`update items set last_child_no = ${no}, updated_at = now() where id = ${parent.id}`);
  }
  await tx.execute(sql`
    update items set
      parent_id = ${parent.id},
      no = ${no},
      sort_order = (select coalesce(max(sort_order), 0) + 1 from items),
      updated_at = now()
    where id = ${id}`);
  return { id, no };
}
