/** Dấu Today của người dùng đang đăng nhập. Mục ngoài phạm vi thì như không có. */
import { and, asc, count, eq, max, sql } from 'drizzle-orm';
import { MAX_TODAY_MARKS } from '../../src/modules/projects/domain/today';
import type { Database } from '../db/client';
import { todayMarks } from '../db/schema';
import { scopesOf, type Actor } from '../write/access';
import { RuleError } from '../write/errors';

const GONE = 'Mục không còn tồn tại.';
const FULL = `Danh sách Hôm nay chỉ chứa tối đa ${MAX_TODAY_MARKS} mục. Bỏ bớt dấu rồi thử lại.`;

const mine = (userId: string) => eq(todayMarks.userId, userId);

export async function list(db: Database, actor: Actor): Promise<string[]> {
  const rows = await db
    .select({ itemId: todayMarks.itemId })
    .from(todayMarks)
    .where(mine(actor.id))
    .orderBy(asc(todayMarks.position), asc(todayMarks.markedAt), asc(todayMarks.itemId))
    .limit(MAX_TODAY_MARKS);
  const ids = rows.map((row) => row.itemId);
  if (actor.role === 'superadmin') return ids;
  const scopes = await scopesOf(db, actor, ids);
  return ids.filter((id) => scopes.get(id)?.visible === true);
}

/** Người chỉ xem cũng đánh dấu được: dấu là việc riêng, không đổi dữ liệu dự án. */
export async function mark(db: Database, actor: Actor, itemId: string): Promise<void> {
  // Superadmin cũng phải hỏi: mục không còn thì không có trong kết quả.
  if (!(await scopesOf(db, actor, [itemId])).get(itemId)?.visible) throw new RuleError(GONE);
  const [existing] = await db
    .select({ itemId: todayMarks.itemId })
    .from(todayMarks)
    .where(and(mine(actor.id), eq(todayMarks.itemId, itemId)));
  if (existing) return;
  const [{ total, last }] = await db
    .select({ total: count(), last: max(todayMarks.position) })
    .from(todayMarks)
    .where(mine(actor.id));
  if (total >= MAX_TODAY_MARKS) throw new RuleError(FULL);
  // Dấu mới xuống cuối thứ tự ưu tiên.
  await db.insert(todayMarks).values({ userId: actor.id, itemId, position: (last ?? 0) + 1 }).onConflictDoNothing();
}

/** Xếp lại thứ tự ưu tiên theo danh sách gửi lên; một câu lệnh. Mã không phải dấu của người này thì không đụng tới. */
export async function reorder(db: Database, userId: string, itemIds: readonly string[]): Promise<void> {
  const rows = sql.join(
    itemIds.map((id, index) => sql`(${id}::text, ${index + 1}::int)`),
    sql`, `,
  );
  await db.execute(sql`
    update ${todayMarks} set position = o.n from (values ${rows}) as o(id, n)
    where ${todayMarks.userId} = ${userId} and ${todayMarks.itemId} = o.id`);
}

export async function unmark(db: Database, userId: string, itemId: string): Promise<void> {
  await db.delete(todayMarks).where(and(mine(userId), eq(todayMarks.itemId, itemId)));
}
