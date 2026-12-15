/** Folder Notes của người đang đăng nhập. Mọi câu lệnh lọc theo chủ, kể cả Superadmin. */
import { and, count, eq, sql } from 'drizzle-orm';
import { canCreateIn, canMoveFolder, subtreeOf } from '../../src/modules/notes/domain/folders';
import { MAX_DEPTH, MAX_FOLDERS, type Folder } from '../../src/modules/notes/domain/types';
import type { Database } from '../db/client';
import { noteFolders, notes } from '../db/schema';
import { RuleError } from '../write/errors';
import type { Transaction } from '../write/policy';
import { withUserLock } from './lock';

const TOO_DEEP = `Folder chỉ được tối đa ${MAX_DEPTH} cấp.`;
const INTO_SELF = 'Không chuyển được folder vào chính nó.';
const FULL = `Mỗi người tối đa ${MAX_FOLDERS} folder. Xóa bớt rồi thử lại.`;
const TAKEN = 'Không tạo được folder, hãy thử lại.';

const own = (userId: string, id: string) => and(eq(noteFolders.userId, userId), eq(noteFolders.id, id));

export const listFolders = (db: Database | Transaction, userId: string): Promise<Folder[]> =>
  db
    .select({ id: noteFolders.id, parentId: noteFolders.parentId, name: noteFolders.name, noteCount: count(notes.id) })
    .from(noteFolders)
    .leftJoin(notes, and(eq(notes.folderId, noteFolders.id), eq(notes.userId, noteFolders.userId)))
    .where(eq(noteFolders.userId, userId))
    .groupBy(noteFolders.id)
    .limit(MAX_FOLDERS);

export type Created = { folder: Folder; created: boolean } | 'missing';

/** `created: false`: mã đã là folder của người này (lượt tạo gửi lại). `missing`: folder cha không phải của mình. */
export const createFolder = (
  db: Database,
  userId: string,
  { id, parentId, name }: { id: string; parentId: string | null; name: string },
): Promise<Created> =>
  withUserLock(db, userId, async (tx) => {
    const folders = await listFolders(tx, userId);
    const existing = folders.find((f) => f.id === id);
    if (existing) return { folder: existing, created: false };
    if (parentId !== null && !folders.some((f) => f.id === parentId)) return 'missing';
    if (folders.length >= MAX_FOLDERS) throw new RuleError(FULL);
    if (!canCreateIn(folders, parentId)) throw new RuleError(TOO_DEEP);
    const [row] = await tx.insert(noteFolders).values({ id, userId, parentId, name }).onConflictDoNothing().returning({ id: noteFolders.id });
    if (!row) throw new RuleError(TAKEN);
    return { folder: { id, parentId, name, noteCount: 0 }, created: true };
  });

export const updateFolder = (
  db: Database,
  userId: string,
  id: string,
  { name, parentId }: { name?: string; parentId?: string | null },
): Promise<'ok' | 'missing'> =>
  withUserLock(db, userId, async (tx) => {
    const folders = await listFolders(tx, userId);
    if (!folders.some((f) => f.id === id)) return 'missing';
    if (parentId !== undefined) {
      if (parentId !== null && !folders.some((f) => f.id === parentId)) return 'missing';
      if (parentId !== null && subtreeOf(folders, id).includes(parentId)) throw new RuleError(INTO_SELF);
      if (!canMoveFolder(folders, id, parentId)) throw new RuleError(TOO_DEEP);
    }
    await tx
      .update(noteFolders)
      .set({ ...(name === undefined ? {} : { name }), ...(parentId === undefined ? {} : { parentId }), updatedAt: sql`now()` })
      .where(own(userId, id));
    return 'ok';
  });

/** Folder con và note bên trong xóa theo (ràng buộc `ON DELETE CASCADE`). */
export const deleteFolder = (db: Database, userId: string, id: string): Promise<void> =>
  withUserLock(db, userId, async (tx) => void (await tx.delete(noteFolders).where(own(userId, id))));
