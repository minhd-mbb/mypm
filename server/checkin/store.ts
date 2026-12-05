/** Check-in công việc của người dùng đang đăng nhập. Mọi giá trị đi bằng tham số. */
import { and, count, desc, eq, gte, lt } from 'drizzle-orm';
import { HISTORY_LIMIT, REPORT_LIMIT, type CheckIn, type CheckInRow } from '../../src/modules/projects/domain/checkin';
import type { Database } from '../db/client';
import { checkins } from '../db/schema';
import { requireWrite, scopesOf, type Actor } from '../write/access';
import { RuleError } from '../write/errors';

/** Lỗi của PostgreSQL khi `item_id` không trỏ tới mục nào. */
const FOREIGN_KEY_VIOLATION = '23503';

/** Số lần check-in của từng mục từ `since`. */
export async function todayCounts(db: Database, userId: string, since: Date): Promise<Record<string, number>> {
  const rows = await db
    .select({ itemId: checkins.itemId, n: count() })
    .from(checkins)
    .where(and(eq(checkins.userId, userId), gte(checkins.checkedAt, since)))
    .groupBy(checkins.itemId);
  return Object.fromEntries(rows.map((row) => [row.itemId, row.n]));
}

const GONE = 'Mục không còn tồn tại.';

/** Mục nằm trong phạm vi của người này (Space khung thì không). */
const reaches = async (db: Database, actor: Actor, itemId: string): Promise<boolean> =>
  actor.role === 'superadmin' || (await scopesOf(db, actor, [itemId])).get(itemId)?.inside === true;

/** Các lần check-in gần nhất của một mục (mới trước) và tổng số. Mục ngoài phạm vi thì như chưa có gì. */
export async function history(db: Database, actor: Actor, itemId: string): Promise<{ rows: CheckIn[]; total: number }> {
  if (!(await reaches(db, actor, itemId))) return { rows: [], total: 0 };
  const userId = actor.id;
  const mine = and(eq(checkins.itemId, itemId), eq(checkins.userId, userId));
  const rows = await db
    .select({ id: checkins.id, at: checkins.checkedAt, note: checkins.note })
    .from(checkins)
    .where(mine)
    .orderBy(desc(checkins.checkedAt), desc(checkins.id))
    .limit(HISTORY_LIMIT);
  const [{ total }] = await db.select({ total: count() }).from(checkins).where(mine);
  return { rows: rows.map((row) => ({ id: row.id, at: row.at.toISOString(), note: row.note })), total };
}

/**
 * Check-in của người này ở mọi mục trong [from, to), mới trước. Mục ngoài phạm vi bị bỏ. `truncated`: còn dòng cũ hơn
 * chưa trả.
 */
export async function range(db: Database, actor: Actor, from: Date, to: Date): Promise<{ rows: CheckInRow[]; truncated: boolean }> {
  const found = await db
    .select({ id: checkins.id, itemId: checkins.itemId, at: checkins.checkedAt, note: checkins.note })
    .from(checkins)
    .where(and(eq(checkins.userId, actor.id), gte(checkins.checkedAt, from), lt(checkins.checkedAt, to)))
    .orderBy(desc(checkins.checkedAt), desc(checkins.id))
    .limit(REPORT_LIMIT + 1);
  let rows = found.slice(0, REPORT_LIMIT);
  if (actor.role !== 'superadmin') {
    const scopes = await scopesOf(db, actor, [...new Set(rows.map((row) => row.itemId))]);
    rows = rows.filter((row) => scopes.get(row.itemId)?.inside === true);
  }
  return { rows: rows.map((row) => ({ ...row, at: row.at.toISOString() })), truncated: found.length > REPORT_LIMIT };
}

/** Thêm một lần check-in; giờ do database đặt. Mục không còn thì ném `RuleError`. */
export async function add(db: Database, actor: Actor, itemId: string, note: string): Promise<CheckIn> {
  requireWrite(actor);
  if (!(await reaches(db, actor, itemId))) throw new RuleError(GONE);
  const userId = actor.id;
  try {
    const [row] = await db
      .insert(checkins)
      .values({ itemId, userId, note })
      .returning({ id: checkins.id, at: checkins.checkedAt, note: checkins.note });
    return { id: row.id, at: row.at.toISOString(), note: row.note };
  } catch (error) {
    const { code, cause } = error as { code?: string; cause?: { code?: string } };
    if ((cause?.code ?? code) === FOREIGN_KEY_VIOLATION) throw new RuleError(GONE);
    throw error;
  }
}

/** Xóa một lần check-in của chính người dùng; dòng không còn hoặc của người khác thì không làm gì. */
export async function remove(db: Database, userId: string, id: number): Promise<void> {
  await db.delete(checkins).where(and(eq(checkins.id, id), eq(checkins.userId, userId)));
}
