/** Kiểm Dependency ở API: so dữ liệu trước và sau khi ghi, trong cùng transaction. Luật ở `domain/dependency.ts`. */
import { sql } from 'drizzle-orm';
import { createProblem, savedProblem } from '../../src/modules/projects/domain/dependency';
import type { Item, Items } from '../../src/modules/projects/domain/types';
import { NO_RIGHT, scopesOf, type Actor } from './access';
import { RuleError } from './errors';
import type { Transaction } from './policy';

type Row = Record<'id' | 'type' | 'name' | 'status', string> &
  Record<'parent_id' | 'start_date' | 'end_date' | 'predecessor_id', string | null>;

/** Đủ trường để tính lịch và trạng thái của mục cha. */
async function load(tx: Transaction): Promise<Items> {
  const rows = await tx.execute<Row>(
    sql`select id, type, parent_id, name, status, start_date::text, end_date::text, predecessor_id from items`,
  );
  return Object.fromEntries(
    rows.map((row) => {
      const item = {
        id: row.id,
        type: row.type,
        parentId: row.parent_id,
        name: row.name,
        description: '',
        status: row.status,
        ...(row.start_date && { start: row.start_date }),
        ...(row.end_date && { end: row.end_date }),
        ...(row.predecessor_id && { predecessorId: row.predecessor_id }),
      } as Item;
      return [row.id, item];
    }),
  );
}

async function hasLinks(tx: Transaction): Promise<boolean> {
  const [{ found }] = await tx.execute<{ found: boolean }>(
    sql`select exists (select 1 from items where predecessor_id is not null) as found`,
  );
  return found;
}

/** Nối, bỏ nối cần sửa được cả hai mục (mục được ghi đã kiểm ở `authorizePatches`). */
async function authorizeLinks(tx: Transaction, actor: Actor, before: Items, after: Items): Promise<void> {
  if (actor.role === 'superadmin') return;
  const others = new Set<string>();
  for (const item of Object.values(after)) {
    const old = before[item.id]?.predecessorId;
    if (old === item.predecessorId) continue;
    for (const id of [old, item.predecessorId]) if (id && after[id]) others.add(id);
  }
  if (!others.size) return;
  const scopes = await scopesOf(tx, actor, [...others]);
  for (const id of others) if (!scopes.get(id)?.inside) throw new RuleError(NO_RIGHT);
}

/** Trước khi tạo mục dưới `parentId`: cùng luật với giao diện (`createProblem`). */
export async function guardCreate(
  tx: Transaction,
  parentId: string | null,
  entries: readonly { start?: string | null; status?: string }[],
): Promise<void> {
  if (parentId === null || !(await hasLinks(tx))) return;
  const items = await load(tx);
  for (const entry of entries) {
    const problem = createProblem(items, parentId, entry);
    if (problem) throw new RuleError(problem);
  }
}

/**
 * Chạy `write` rồi từ chối cả gói nếu kết quả trái luật. `linking`: gói có đổi kết nối; không có và chưa có kết nối
 * nào thì không đọc thêm gì.
 */
export async function guardLinks<T>(tx: Transaction, actor: Actor, linking: boolean, write: () => Promise<T>): Promise<T> {
  if (!linking && !(await hasLinks(tx))) return write();
  const before = await load(tx);
  const result = await write();
  const after = await load(tx);
  await authorizeLinks(tx, actor, before, after);
  const problem = savedProblem(before, after);
  if (problem) throw new RuleError(problem);
  return result;
}
