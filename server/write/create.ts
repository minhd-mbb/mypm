/** Tạo mục. API quyết định cấp, ID, số và thứ tự. */
import { inArray, sql } from 'drizzle-orm';
import type { Change, Created, NewBatch, NewItem } from '../../src/modules/projects/domain/changes';
import { canBulk } from '../../src/modules/projects/domain/bulk';
import { childTypeOf } from '../../src/modules/projects/domain/remove';
import type { Item, ItemType } from '../../src/modules/projects/domain/types';
import type { Database } from '../db/client';
import { items } from '../db/schema';
import type { Actor } from './access';
import { guardCreate } from './links';
import { authorizeCreate, lock, RuleError, usedChildNo, type Transaction } from './policy';

/** Lỗi của PostgreSQL do trùng giá trị duy nhất (hai lượt tạo cùng lúc). */
const UNIQUE_VIOLATION = '23505';

const NO_CHILD = 'Không thêm được mục dưới mục này.';
const NO_BATCH = 'Không thêm nhiều mục dưới mục này được.';

/** `rank`: chỗ đứng do giao diện đặt sẵn; không có thì xuống cuối. */
async function insert(tx: Transaction, actor: Actor, input: NewItem, rank?: number): Promise<Item> {
  // Không có cha là tạo Space.
  const parent = input.parentId === null ? null : await lock(tx, input.parentId);
  const type = parent === null ? 'space' : parent && childTypeOf(parent.type);
  if (!type) throw new RuleError(NO_CHILD);
  // Kiểm quyền trước khi kiểm key và mã, để người không có quyền không dò được gì.
  await authorizeCreate(tx, actor, input.parentId, type, NO_CHILD);

  const { code } = input;
  const keyed = type === 'space' || type === 'project';
  if (keyed !== (code !== undefined)) throw new RuleError('Chỉ Space và Project cần key, và bắt buộc phải có.');
  if (code !== undefined) {
    const used = await tx.execute(sql`
      select 1 from items where code = ${code}
      union all
      select 1 from retired_codes where code = ${code}`);
    if (used.length > 0) throw new RuleError('Key đã được dùng.');
  }
  const taken = await tx.execute(sql`select 1 from items where id = ${input.id}`);
  if (taken.length > 0) throw new RuleError('Mã mục đã tồn tại.');

  // Space, Project dùng key chữ; Epic trở xuống nhận số mới ở cha.
  let no: number | null = null;
  if (!keyed && parent) {
    no = (await usedChildNo(tx, parent)) + 1;
    await tx.execute(sql`update items set last_child_no = ${no}, updated_at = now() where id = ${parent.id}`);
  }
  const [made] = await tx
    .insert(items)
    .values({
      id: input.id,
      type,
      parentId: input.parentId,
      sortOrder: rank ?? sql`(select coalesce(max(sort_order), 0) + 1 from items)`,
      name: input.name,
      description: input.description,
      startDate: input.start || null,
      endDate: input.end || null,
      status: input.status,
      urgent: input.urgent,
      code: code ?? null,
      no,
    })
    .returning({ uid: items.uid, rank: items.sortOrder });

  const { id, parentId, name, description, start, end, status, urgent } = input;
  return {
    uid: made.uid,
    rank: made.rank,
    id,
    type,
    parentId,
    name,
    description,
    ...(start ? { start } : {}),
    ...(end ? { end } : {}),
    status,
    ...(urgent ? { urgent } : {}),
    ...(code !== undefined ? { code } : {}),
    ...(no !== null ? { no } : {}),
  };
}

type CreateChange = Extract<Change, { op: 'create' }>;

/**
 * Thêm nhanh trong `POST /api/changes`. Mã đã có dưới đúng cha đó là lượt gửi lại (phản hồi trước bị mất): chỉ ghi
 * lại tên và chỗ đứng.
 */
export async function createFromChange(tx: Transaction, actor: Actor, change: CreateChange): Promise<Created> {
  const { id, parentId, name, rank } = change;
  const [existing] = await tx.execute<{ uid: string; type: ItemType; parent_id: string | null; no: number | null }>(
    sql`select uid, type, parent_id, no from items where id = ${id}`,
  );
  if (existing?.parent_id === parentId) {
    await authorizeCreate(tx, actor, parentId, existing.type, NO_CHILD);
    await tx.execute(sql`update items set name = ${name}, sort_order = ${rank}, updated_at = now() where id = ${id}`);
    return { id, uid: Number(existing.uid), no: existing.no, rank };
  }
  const made = await insert(tx, actor, { id, parentId, name, description: '', status: 'todo', urgent: false }, rank);
  return { id, uid: made.uid!, no: made.no ?? null, rank };
}

async function insertBatch(tx: Transaction, actor: Actor, { parentId, items: entries }: NewBatch): Promise<Item[]> {
  const parent = await lock(tx, parentId);
  const top = parent && childTypeOf(parent.type);
  if (!parent || !top || !canBulk(top)) throw new RuleError(NO_BATCH);
  await authorizeCreate(tx, actor, parentId, top, NO_BATCH);

  const taken = await tx
    .select({ id: items.id })
    .from(items)
    .where(inArray(items.id, entries.map((entry) => entry.id)))
    .limit(1);
  if (taken.length > 0) throw new RuleError('Mã mục đã tồn tại.');

  let topNo = await usedChildNo(tx, parent);
  const [{ last }] = await tx.execute<{ last: number }>(sql`select coalesce(max(sort_order), 0) as last from items`);
  const rows: (typeof items.$inferInsert & { type: ItemType; no: number })[] = [];
  for (const [index, entry] of entries.entries()) {
    const above = entry.parent === null ? null : rows[entry.parent];
    const type = above ? childTypeOf(above.type) : top;
    if (!type) throw new RuleError('Có mục nằm dưới cấp không thể có cấp dưới.');
    // Mục dưới mục vừa tạo được đánh số từ 1; số lớn nhất đã cấp ghi luôn vào mục cha mới.
    const no = above ? (above.lastChildNo = (above.lastChildNo ?? 0) + 1) : ++topNo;
    rows.push({
      id: entry.id,
      type,
      parentId: above ? above.id : parent.id,
      sortOrder: last + index + 1,
      name: entry.name.trim(),
      startDate: entry.start || null,
      endDate: entry.end || null,
      status: 'todo',
      no,
    });
  }

  await tx.execute(sql`update items set last_child_no = ${topNo}, updated_at = now() where id = ${parent.id}`);
  // Một câu chèn cho cả gói: số truy vấn không tăng theo số mục.
  const saved = await tx.insert(items).values(rows).returning({ uid: items.uid, id: items.id });
  const uids = new Map(saved.map((row) => [row.id, row.uid]));
  return rows.map((row) => ({
    uid: uids.get(row.id)!,
    id: row.id,
    type: row.type,
    parentId: row.parentId!,
    name: row.name,
    description: '',
    ...(row.startDate ? { start: row.startDate } : {}),
    ...(row.endDate ? { end: row.endDate } : {}),
    status: 'todo',
    rank: row.sortOrder as number,
    no: row.no,
    ...(row.lastChildNo ? { lastChildNo: row.lastChildNo } : {}),
  }));
}

/** Lỗi trùng giá trị duy nhất đổi thành lỗi quy tắc. */
async function inTransaction<T>(db: Database, run: (tx: Transaction) => Promise<T>): Promise<T> {
  try {
    return await db.transaction(run);
  } catch (error) {
    const { code, cause } = error as { code?: string; cause?: { code?: string } };
    if ((cause?.code ?? code) === UNIQUE_VIOLATION) throw new RuleError('Key hoặc mã mục đã được dùng.');
    throw error;
  }
}

export const createItem = (db: Database, actor: Actor, input: NewItem): Promise<Item> =>
  inTransaction(db, async (tx) => {
    // Quyền kiểm trong `insert`; lỗi luật kiểm sau để người không có quyền không dò được mục khác.
    const made = await insert(tx, actor, input);
    await guardCreate(tx, actor, input.parentId, [input]);
    return made;
  });

/** Tạo cả gói hoặc không tạo gì. */
export const createBatch = (db: Database, actor: Actor, batch: NewBatch): Promise<Item[]> =>
  inTransaction(db, async (tx) => {
    const made = await insertBatch(tx, actor, batch);
    await guardCreate(tx, actor, batch.parentId, batch.items);
    return made;
  });
