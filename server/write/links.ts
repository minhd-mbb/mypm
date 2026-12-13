/** Kiểm Dependency ở API: so dữ liệu trước và sau khi ghi, trong cùng transaction. Luật ở `domain/dependency.ts`. */
import { sql } from 'drizzle-orm';
import { createProblem, savedProblem } from '../../src/modules/projects/domain/dependency';
import { buildTree } from '../../src/modules/projects/domain/tree';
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

/** Khóa chung của các lượt ghi có kết nối, giữ tới hết transaction. */
const LINK_LOCK = 4_012_026;

/** Hai lượt cùng lúc không thấy thay đổi của nhau nên có thể cùng qua được kiểm vòng: xếp hàng chúng. */
const serialize = (tx: Transaction) => tx.execute(sql`select pg_advisory_xact_lock(${LINK_LOCK})`);

const HIDDEN = 'một mục bạn không được xem';

/** Lời từ chối không được nêu tên mục người gửi không xem được: che tên các mục có kết nối ngoài tầm nhìn. */
async function hideNames(tx: Transaction, actor: Actor, sets: Items[]): Promise<Items[]> {
  if (actor.role === 'superadmin') return sets;
  const ids = new Set(
    sets.flatMap((items) =>
      Object.values(items).flatMap((item) => (item.predecessorId ? [item.id, item.predecessorId] : [])),
    ),
  );
  const scopes = await scopesOf(tx, actor, [...ids]);
  return sets.map((items) =>
    Object.fromEntries(
      Object.entries(items).map(([id, item]) => [
        id,
        ids.has(id) && !scopes.get(id)?.visible ? { ...item, name: HIDDEN } : item,
      ]),
    ),
  );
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
  actor: Actor,
  parentId: string | null,
  entries: readonly { start?: string | null; status?: string }[],
): Promise<void> {
  if (parentId === null || !(await hasLinks(tx))) return;
  await serialize(tx);
  const items = await load(tx);
  const tree = buildTree(items);
  for (const entry of entries) {
    if (!createProblem(items, parentId, entry, tree)) continue;
    const [seen] = await hideNames(tx, actor, [items]);
    throw new RuleError(createProblem(seen, parentId, entry)!);
  }
}

/**
 * Chạy `write` rồi từ chối cả gói nếu kết quả trái luật. `linking`: gói có đổi kết nối; không có và chưa có kết nối
 * nào thì không đọc thêm gì. Gói không đụng cha, ngày, trạng thái hay kết nối thì người gọi không cần qua đây.
 */
export async function guardLinks<T>(tx: Transaction, actor: Actor, linking: boolean, write: () => Promise<T>): Promise<T> {
  if (!linking && !(await hasLinks(tx))) return write();
  await serialize(tx);
  const before = await load(tx);
  const result = await write();
  const after = await load(tx);
  await authorizeLinks(tx, actor, before, after);
  if (savedProblem(before, after)) {
    const [seenBefore, seenAfter] = await hideNames(tx, actor, [before, after]);
    throw new RuleError(savedProblem(seenBefore, seenAfter)!);
  }
  return result;
}
