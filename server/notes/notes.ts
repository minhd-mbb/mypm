/** Note của người đang đăng nhập. Mọi câu lệnh lọc theo chủ, kể cả Superadmin. */
import { and, count, eq, sql } from 'drizzle-orm';
import { MAX_NOTES, type NoteDoc } from '../../src/modules/notes/domain/types';
import type { Database } from '../db/client';
import { noteFolders, notes } from '../db/schema';
import { RuleError } from '../write/errors';
import type { Transaction } from '../write/policy';
import { withUserLock } from './lock';

const FULL = `Mỗi người tối đa ${MAX_NOTES.toLocaleString('vi-VN')} note. Xóa bớt rồi thử lại.`;
const TAKEN = 'Không tạo được note, hãy thử lại.';

const own = (userId: string, id: string) => and(eq(notes.userId, userId), eq(notes.id, id));
const document = { title: notes.title, content: notes.content, folderId: notes.folderId, version: notes.version };

async function ownsFolder(tx: Transaction, userId: string, id: string): Promise<boolean> {
  const [row] = await tx
    .select({ id: noteFolders.id })
    .from(noteFolders)
    .where(and(eq(noteFolders.userId, userId), eq(noteFolders.id, id)));
  return !!row;
}

/**
 * Danh sách note của một folder (`null`: gốc), không kèm nội dung, mới sửa trước. Database đóng gói JSON sẵn để API
 * không tốn CPU dựng lại (giới hạn 10 ms của Workers).
 */
export async function listNotesJson(db: Database, userId: string, folderId: string | null): Promise<string> {
  const inFolder = folderId === null ? sql`folder_id is null` : sql`folder_id = ${folderId}`;
  const [row] = await db.execute<{ notes: string }>(sql`
    select coalesce(
      json_agg(json_build_object('id', id, 'title', title, 'updatedAt', updated_at) order by updated_at desc, id desc), '[]'
    )::text as notes
    from notes where user_id = ${userId} and ${inFolder}`);
  return row.notes;
}

export async function findNote(db: Database | Transaction, userId: string, id: string): Promise<NoteDoc | undefined> {
  const [note] = await db.select(document).from(notes).where(own(userId, id));
  return note as NoteDoc | undefined;
}

export type Created = { note: NoteDoc; created: boolean } | 'missing';

/** `created: false`: mã đã là note của người này (lượt tạo gửi lại). `missing`: folder không phải của mình. */
export const createNote = (db: Database, userId: string, id: string, folderId: string | null): Promise<Created> =>
  withUserLock(db, userId, async (tx) => {
    const existing = await findNote(tx, userId, id);
    if (existing) return { note: existing, created: false };
    if (folderId !== null && !(await ownsFolder(tx, userId, folderId))) return 'missing';
    const [{ total }] = await tx.select({ total: count() }).from(notes).where(eq(notes.userId, userId));
    if (total >= MAX_NOTES) throw new RuleError(FULL);
    const [note] = await tx.insert(notes).values({ id, userId, folderId }).onConflictDoNothing().returning(document);
    if (!note) throw new RuleError(TAKEN);
    return { note: note as NoteDoc, created: true };
  });

export type Saved = { version: number } | 'conflict' | 'missing';

/** `content`: chuỗi JSON đã kiểm, để chỉ phải chuyển đổi một lần. */
export async function saveNote(
  db: Database,
  userId: string,
  id: string,
  { version, title, content }: { version: number; title: string; content: string },
): Promise<Saved> {
  const value = sql`${content}::text::jsonb`;
  const [updated] = await db
    .update(notes)
    .set({ title, content: value, version: sql`${notes.version} + 1`, updatedAt: sql`now()` })
    .where(and(own(userId, id), eq(notes.version, version)))
    .returning({ version: notes.version });
  if (updated) return updated;
  const [current] = await db
    .select({ version: notes.version, same: sql<boolean>`${notes.title} = ${title} and ${notes.content} = ${value}` })
    .from(notes)
    .where(own(userId, id));
  if (!current) return 'missing';
  // Phản hồi của lượt trước bị mất rồi gửi lại đúng nội dung: coi như đã lưu.
  return current.same ? { version: current.version } : 'conflict';
}

/** Chỉ đổi folder: `version` và ngày sửa giữ nguyên nên bản đang soạn không bị coi là xung đột. */
export const moveNote = (db: Database, userId: string, id: string, folderId: string | null): Promise<'ok' | 'missing'> =>
  withUserLock(db, userId, async (tx) => {
    if (folderId !== null && !(await ownsFolder(tx, userId, folderId))) return 'missing';
    const [moved] = await tx.update(notes).set({ folderId }).where(own(userId, id)).returning({ id: notes.id });
    return moved ? 'ok' : 'missing';
  });

export async function deleteNote(db: Database, userId: string, id: string): Promise<void> {
  await db.delete(notes).where(own(userId, id));
}
