/** Feedback giai đoạn beta: mỗi người dùng một bản, lưu là ghi đè. Tính năng tạm, sẽ gỡ. */
import { eq } from 'drizzle-orm';
import type { Database } from '../db/client';
import { feedback } from '../db/schema';

export const MAX_FEEDBACK_CHARS = 20_000;

export async function readFeedback(db: Database, userId: string) {
  const [row] = await db
    .select({ content: feedback.content, updatedAt: feedback.updatedAt })
    .from(feedback)
    .where(eq(feedback.userId, userId));
  return row ? { content: row.content, updatedAt: row.updatedAt.toISOString() } : { content: '', updatedAt: null };
}

/** Nội dung trắng thì xóa bản đã lưu. */
export async function writeFeedback(db: Database, userId: string, content: string) {
  if (!content.trim()) {
    await db.delete(feedback).where(eq(feedback.userId, userId));
    return { updatedAt: null };
  }
  const updatedAt = new Date();
  await db
    .insert(feedback)
    .values({ userId, content, updatedAt })
    .onConflictDoUpdate({ target: feedback.userId, set: { content, updatedAt } });
  return { updatedAt: updatedAt.toISOString() };
}
