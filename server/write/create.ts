/** Tạo một mục. API quyết định cấp, ID, số và thứ tự. */
import { sql } from 'drizzle-orm';
import type { NewItem } from '../../src/modules/projects/domain/changes';
import { childTypeOf } from '../../src/modules/projects/domain/remove';
import type { Item } from '../../src/modules/projects/domain/types';
import type { Database } from '../db/client';
import { items } from '../db/schema';
import { lock, RuleError, usedChildNo, type Transaction } from './policy';

/** Lỗi của PostgreSQL do trùng giá trị duy nhất (hai lượt tạo cùng lúc). */
const UNIQUE_VIOLATION = '23505';

async function insert(tx: Transaction, input: NewItem): Promise<Item> {
  const parent = await lock(tx, input.parentId);
  const type = parent && childTypeOf(parent.type);
  if (!parent || !type) throw new RuleError('Không thêm được mục dưới mục này.');

  const { code } = input;
  if ((type === 'project') !== (code !== undefined)) throw new RuleError('Chỉ Project cần key, và bắt buộc phải có.');
  if (code !== undefined) {
    const used = await tx.execute(sql`
      select 1 from items where code = ${code}
      union all
      select 1 from retired_codes where code = ${code}`);
    if (used.length > 0) throw new RuleError('Key đã được dùng.');
  }
  const taken = await tx.execute(sql`select 1 from items where id = ${input.id}`);
  if (taken.length > 0) throw new RuleError('Mã mục đã tồn tại.');

  // Project dùng key chữ; Epic trở xuống nhận số mới ở cha.
  let no: number | null = null;
  if (type !== 'project') {
    no = (await usedChildNo(tx, parent)) + 1;
    await tx.execute(sql`update items set last_child_no = ${no}, updated_at = now() where id = ${parent.id}`);
  }
  const [{ uid }] = await tx
    .insert(items)
    .values({
      id: input.id,
      type,
      parentId: parent.id,
      sortOrder: sql`(select coalesce(max(sort_order), 0) + 1 from items)`,
      name: input.name,
      description: input.description,
      startDate: input.start,
      endDate: input.end,
      status: input.status,
      urgent: input.urgent,
      code: code ?? null,
      no,
    })
    .returning({ uid: items.uid });

  const { id, parentId, name, description, start, end, status, urgent } = input;
  return {
    uid,
    id,
    type,
    parentId,
    name,
    description,
    start,
    end,
    status,
    ...(urgent ? { urgent } : {}),
    ...(code !== undefined ? { code } : {}),
    ...(no !== null ? { no } : {}),
  };
}

export async function createItem(db: Database, input: NewItem): Promise<Item> {
  try {
    return await db.transaction((tx) => insert(tx, input));
  } catch (error) {
    const { code, cause } = error as { code?: string; cause?: { code?: string } };
    if ((cause?.code ?? code) === UNIQUE_VIOLATION) throw new RuleError('Key hoặc mã mục đã được dùng.');
    throw error;
  }
}
