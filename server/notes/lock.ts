import { sql } from 'drizzle-orm';
import type { Database } from '../db/client';
import type { Transaction } from '../write/policy';

/** Không gian khóa hai số của Notes, tách khỏi khóa một số của Dependency. */
const NOTES_LOCK = 4_012_027;

/**
 * Xếp hàng các lượt ghi đổi cấu trúc (tạo, chuyển, xóa) của một người: hai lượt cùng lúc không thể cùng qua kiểm tra
 * số cấp, vòng lặp hay số lượng.
 */
export const withUserLock = <T>(db: Database, userId: string, run: (tx: Transaction) => Promise<T>): Promise<T> =>
  db.transaction(async (tx) => {
    await tx.execute(sql`select pg_advisory_xact_lock(${NOTES_LOCK}::int, hashtext(${userId}))`);
    return run(tx);
  });
