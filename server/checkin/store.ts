/** Check-in công việc của người dùng đang đăng nhập. Mọi giá trị đi bằng tham số. */
import { and, count, desc, eq, gte } from 'drizzle-orm';
import { HISTORY_LIMIT, type CheckIn } from '../../src/modules/projects/domain/checkin';
import type { Database } from '../db/client';
import { checkins } from '../db/schema';
import { RuleError } from '../write/policy';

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

/** Các lần check-in gần nhất của một mục (mới trước) và tổng số. */
export async function history(db: Database, userId: string, itemId: string): Promise<{ rows: CheckIn[]; total: number }> {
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

/** Thêm một lần check-in; giờ do database đặt. Mục không còn thì ném `RuleError`. */
export async function add(db: Database, userId: string, itemId: string, note: string): Promise<CheckIn> {
  try {
    const [row] = await db
      .insert(checkins)
      .values({ itemId, userId, note })
      .returning({ id: checkins.id, at: checkins.checkedAt, note: checkins.note });
    return { id: row.id, at: row.at.toISOString(), note: row.note };
  } catch (error) {
    const { code, cause } = error as { code?: string; cause?: { code?: string } };
    if ((cause?.code ?? code) === FOREIGN_KEY_VIOLATION) throw new RuleError('Mục không còn tồn tại.');
    throw error;
  }
}

/** Xóa một lần check-in của chính người dùng; dòng không còn hoặc của người khác thì không làm gì. */
export async function remove(db: Database, userId: string, id: number): Promise<void> {
  await db.delete(checkins).where(and(eq(checkins.id, id), eq(checkins.userId, userId)));
}
