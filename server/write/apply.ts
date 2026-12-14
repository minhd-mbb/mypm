import type { Change, SaveResult } from '../../src/modules/projects/domain/changes';
import type { Database } from '../db/client';
import type { Actor } from './access';
import { createFromChange } from './create';
import { guardLinks } from './links';
import { authorizeDelete, authorizeMove, authorizePatches, RuleError, writeDelete, writeMove, writePatches, type Patch, type Transaction } from './policy';

/** Lỗi của PostgreSQL do dữ liệu trái ràng buộc: vi phạm CHECK. */
const CHECK_VIOLATION = '23514';
/** Ràng buộc "một mục chỉ là mục trước của một mục". */
const PREDECESSOR_UNIQUE = 'items_predecessor_unique';
/** Khóa ngoại của mục trước: mục đó vừa bị xóa (tab khác) nên không nối được. */
const PREDECESSOR_FK = 'items_predecessor_id_items_id_fk';

const pgCode = (error: unknown): string | undefined => {
  const { code, cause } = error as { code?: string; cause?: { code?: string } };
  return cause?.code ?? code;
};

/** Trường có thể làm trái luật Dependency. */
const LINK_FIELDS = ['predecessorId', 'status', 'start', 'end'] as const;

const constraintOf = (error: unknown): string | undefined => {
  const { constraint_name, cause } = error as { constraint_name?: string; cause?: { constraint_name?: string } };
  return cause?.constraint_name ?? constraint_name;
};

async function run(tx: Transaction, actor: Actor, changes: Change[]): Promise<SaveResult> {
  const result: SaveResult = { moved: [] };
  // Các patch liền nhau gộp theo mục rồi ghi một lần; gặp move, delete thì ghi phần đang gom trước.
  const waiting = new Map<string, Patch>();
  const writeWaiting = async () => {
    if (waiting.size === 0) return;
    await authorizePatches(tx, actor, [...waiting.values()]);
    await writePatches(tx, [...waiting.values()]);
    waiting.clear();
  };
  for (const change of changes) {
    if (change.op === 'create') {
      await writeWaiting();
      (result.created ??= []).push(await createFromChange(tx, actor, change));
    } else if (change.op === 'patch') {
      const previous = waiting.get(change.id)?.fields;
      waiting.set(change.id, { id: change.id, fields: { ...previous, ...change.fields } });
    } else {
      await writeWaiting();
      if (change.op === 'delete') {
        if (await authorizeDelete(tx, actor, change.id)) await writeDelete(tx, change.id);
      } else {
        await authorizeMove(tx, actor, change.id, change.parentId);
        result.moved.push(await writeMove(tx, change.id, change.parentId));
      }
    }
  }
  await writeWaiting();
  return result;
}

/** Ghi cả gói trong một transaction: một thay đổi sai thì không gì được ghi. */
export async function applyChanges(db: Database, actor: Actor, changes: Change[]): Promise<SaveResult> {
  try {
    const linking = changes.some((change) => change.op === 'patch' && 'predecessorId' in change.fields);
    // Đổi tên, mô tả… không đụng luật Dependency: khỏi đọc cả cây (giới hạn CPU của Workers).
    const relevant = changes.some((change) => change.op !== 'patch' || LINK_FIELDS.some((field) => field in change.fields));
    return await db.transaction((tx) =>
      relevant ? guardLinks(tx, actor, linking, () => run(tx, actor, changes)) : run(tx, actor, changes),
    );
  } catch (error) {
    if (pgCode(error) === CHECK_VIOLATION) throw new RuleError('Dữ liệu trái ràng buộc.');
    if (constraintOf(error) === PREDECESSOR_UNIQUE) throw new RuleError('Mục đó đã có mục sau.');
    if (constraintOf(error) === PREDECESSOR_FK) throw new RuleError('Mục trước không còn tồn tại.');
    throw error;
  }
}
