/** Bản vẽ của người đang đăng nhập. Mọi câu lệnh lọc theo chủ, kể cả Superadmin. */
import { and, count, desc, eq, sql } from 'drizzle-orm';
import { MAX_MAPS, type MindNode } from '../../src/modules/mindmaps/domain/doc';
import type { Database } from '../db/client';
import { mindmaps } from '../db/schema';
import { RuleError } from '../write/errors';

const FULL = `Mỗi người tối đa ${MAX_MAPS} bản vẽ. Xóa bớt rồi thử lại.`;
const TAKEN = 'Không tạo được bản vẽ, hãy thử lại.';

const own = (userId: string, id: string) => and(eq(mindmaps.userId, userId), eq(mindmaps.id, id));
const content = { id: mindmaps.id, name: mindmaps.name, nodes: mindmaps.nodes, version: mindmaps.version };

export const list = (db: Database, userId: string) =>
  db
    .select({ id: mindmaps.id, name: mindmaps.name, updatedAt: mindmaps.updatedAt })
    .from(mindmaps)
    .where(eq(mindmaps.userId, userId))
    .orderBy(desc(mindmaps.updatedAt), desc(mindmaps.id))
    .limit(MAX_MAPS);

export async function find(db: Database, userId: string, id: string) {
  const [map] = await db.select(content).from(mindmaps).where(own(userId, id));
  return map;
}

/** `created: false`: mã đã là bản vẽ của người này (lượt tạo gửi lại). */
export async function create(db: Database, userId: string, id: string, name: string) {
  const existing = await find(db, userId, id);
  if (existing) return { map: existing, created: false };
  const [{ total }] = await db.select({ total: count() }).from(mindmaps).where(eq(mindmaps.userId, userId));
  if (total >= MAX_MAPS) throw new RuleError(FULL);
  const [map] = await db.insert(mindmaps).values({ id, userId, name }).onConflictDoNothing().returning(content);
  if (!map) throw new RuleError(TAKEN);
  return { map, created: true };
}

export type Saved = { version: number } | 'conflict' | 'missing';

export async function save(
  db: Database,
  userId: string,
  id: string,
  { version, name, nodes }: { version: number; name: string; nodes: MindNode[] },
): Promise<Saved> {
  const value = sql`${JSON.stringify(nodes)}::text::jsonb`;
  const [updated] = await db
    .update(mindmaps)
    .set({ name, nodes: value, version: sql`${mindmaps.version} + 1`, updatedAt: sql`now()` })
    .where(and(own(userId, id), eq(mindmaps.version, version)))
    .returning({ version: mindmaps.version });
  if (updated) return updated;
  const [current] = await db
    .select({ version: mindmaps.version, same: sql<boolean>`${mindmaps.name} = ${name} and ${mindmaps.nodes} = ${value}` })
    .from(mindmaps)
    .where(own(userId, id));
  if (!current) return 'missing';
  // Phản hồi của lượt trước bị mất rồi gửi lại đúng nội dung: coi như đã lưu.
  return current.same ? { version: current.version } : 'conflict';
}

export async function remove(db: Database, userId: string, id: string): Promise<void> {
  await db.delete(mindmaps).where(own(userId, id));
}
