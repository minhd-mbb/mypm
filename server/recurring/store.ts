/** Công việc lặp lại và dấu đã làm của người dùng đang đăng nhập. Mọi giá trị đi bằng tham số. */
import { and, asc, between, eq, inArray, sql } from 'drizzle-orm';
import { addDays } from '../../src/shared/lib/dates';
import {
  occursOn,
  ruleProblem,
  type MonthMode,
  type RecurringTask,
  type Unit,
} from '../../src/modules/projects/domain/recurrence';
import type { Status } from '../../src/modules/projects/domain/types';
import type { Database } from '../db/client';
import { recurringMarks, recurringTasks } from '../db/schema';
import { scopesOf, type Actor } from '../write/access';
import { RuleError } from '../write/policy';

type Row = typeof recurringTasks.$inferSelect;

const GONE = 'Việc không còn tồn tại.';
const NO_TARGET = 'Không gán được vào mục này.';
/** Lỗi của PostgreSQL khi `task_id` không còn trỏ tới việc nào (việc bị xóa giữa chừng). */
const FOREIGN_KEY_VIOLATION = '23503';

const toTask = (row: Row): RecurringTask => ({
  id: row.id,
  name: row.name,
  abbr: row.abbr,
  status: row.status as Status,
  assignee: row.assignee,
  description: row.description,
  start: row.startDate,
  end: row.endDate,
  itemId: row.itemId,
  rule: {
    unit: row.unit as Unit,
    every: row.every,
    monthMode: row.monthMode as MonthMode,
    weekday: row.weekday,
    nth: row.nth,
  },
});

const toValues = (task: RecurringTask) => ({
  name: task.name,
  abbr: task.abbr,
  status: task.status,
  assignee: task.assignee,
  description: task.description,
  unit: task.rule.unit,
  every: task.rule.every,
  monthMode: task.rule.monthMode,
  weekday: task.rule.weekday,
  nth: task.rule.nth,
  startDate: task.start,
  endDate: task.end,
  itemId: task.itemId,
});

async function findOwned(db: Database, userId: string, id: string): Promise<Row | undefined> {
  const [row] = await db
    .select()
    .from(recurringTasks)
    .where(and(eq(recurringTasks.id, id), eq(recurringTasks.userId, userId)));
  return row;
}

/** Mọi việc của người dùng và các dấu có ngày trong khoảng [from, to]. */
export async function list(
  db: Database,
  userId: string,
  from: string,
  to: string,
): Promise<{ tasks: RecurringTask[]; marks: Record<string, string[]> }> {
  const rows = await db
    .select()
    .from(recurringTasks)
    .where(eq(recurringTasks.userId, userId))
    .orderBy(asc(recurringTasks.createdAt), asc(recurringTasks.id));
  // Mã việc có thể trùng tên thuộc tính của Object (ví dụ `constructor`): dùng đối tượng không có nguyên mẫu.
  const marks: Record<string, string[]> = Object.create(null);
  if (rows.length > 0) {
    const found = await db
      .select({ taskId: recurringMarks.taskId, onDate: recurringMarks.onDate })
      .from(recurringMarks)
      .where(
        and(
          inArray(
            recurringMarks.taskId,
            rows.map((row) => row.id),
          ),
          between(recurringMarks.onDate, from, to),
        ),
      )
      .orderBy(asc(recurringMarks.onDate));
    for (const { taskId, onDate } of found) (marks[taskId] ??= []).push(onDate);
  }
  return { tasks: rows.map(toTask), marks };
}

const isForeignKey = (error: unknown): boolean => {
  const { code, cause } = error as { code?: string; cause?: { code?: string } };
  return (cause?.code ?? code) === FOREIGN_KEY_VIOLATION;
};

/** Chỉ gán được vào Space, Project trong phạm vi; không tồn tại và không có quyền trả cùng một lỗi. */
async function requireTarget(db: Database, actor: Actor, itemId: string): Promise<void> {
  const scope = (await scopesOf(db, actor, [itemId])).get(itemId);
  if (!scope?.inside || (scope.type !== 'space' && scope.type !== 'project')) throw new RuleError(NO_TARGET);
}

/** Mục gán bị xóa giữa lúc kiểm và lúc ghi. */
async function writeTarget<T>(run: () => Promise<T>): Promise<T> {
  try {
    return await run();
  } catch (error) {
    if (isForeignKey(error)) throw new RuleError(NO_TARGET);
    throw error;
  }
}

/** Tạo việc. Gửi lại cùng mã của chính mình thì trả bản đã có; mã của người khác thì `RuleError`. */
export async function create(db: Database, actor: Actor, task: RecurringTask): Promise<{ task: RecurringTask; created: boolean }> {
  const userId = actor.id;
  await requireTarget(db, actor, task.itemId!);
  const inserted = await writeTarget(() =>
    db
      .insert(recurringTasks)
      .values({ id: task.id, userId, ...toValues(task) })
      .onConflictDoNothing({ target: recurringTasks.id })
      .returning(),
  );
  if (inserted.length > 0) return { task: toTask(inserted[0]), created: true };
  const existing = await findOwned(db, userId, task.id);
  if (!existing) throw new RuleError('Mã việc đã được dùng.');
  return { task: toTask(existing), created: false };
}

/** Sửa việc: gộp với bản đang có rồi kiểm lại toàn bộ. */
export async function update(
  db: Database,
  actor: Actor,
  id: string,
  fields: Partial<Omit<RecurringTask, 'id'>>,
): Promise<RecurringTask> {
  const userId = actor.id;
  const row = await findOwned(db, userId, id);
  if (!row) throw new RuleError(GONE);
  const merged: RecurringTask = { ...toTask(row), ...fields };
  const problem = ruleProblem(merged);
  if (problem) throw new RuleError(problem);
  // Giữ nguyên mục gán thì không hỏi lại quyền: Space khung hoặc mục đã mất quyền vẫn sửa được việc của mình.
  if (merged.itemId !== null && merged.itemId !== row.itemId) await requireTarget(db, actor, merged.itemId);
  const [saved] = await writeTarget(() =>
    db
      .update(recurringTasks)
      .set({ ...toValues(merged), updatedAt: sql`now()` })
      .where(and(eq(recurringTasks.id, id), eq(recurringTasks.userId, userId)))
      .returning(),
  );
  if (!saved) throw new RuleError(GONE);
  return toTask(saved);
}

/** Xóa việc cùng dấu; việc đã mất hoặc của người khác thì không làm gì. */
export async function remove(db: Database, userId: string, id: string): Promise<void> {
  await db.delete(recurringTasks).where(and(eq(recurringTasks.id, id), eq(recurringTasks.userId, userId)));
}

/**
 * Đánh dấu một lần xuất hiện đã làm. `today` là ngày muộn nhất đánh dấu được (server cho dư một ngày để khỏi lệch
 * múi giờ); ngày phải thật sự là một lần xuất hiện theo luật.
 */
export async function mark(db: Database, userId: string, id: string, date: string, today: string): Promise<void> {
  const row = await findOwned(db, userId, id);
  if (!row) throw new RuleError(GONE);
  if (date > today) throw new RuleError('Chưa đến ngày này.');
  if (!occursOn(toTask(row), date, today)) throw new RuleError('Ngày này không phải một lần xuất hiện của việc.');
  try {
    await db.insert(recurringMarks).values({ taskId: id, onDate: date }).onConflictDoNothing();
  } catch (error) {
    if (isForeignKey(error)) throw new RuleError(GONE);
    throw error;
  }
}

/** Bỏ dấu; chỉ của việc thuộc người dùng này. */
export async function unmark(db: Database, userId: string, id: string, date: string): Promise<void> {
  if (!(await findOwned(db, userId, id))) return;
  await db.delete(recurringMarks).where(and(eq(recurringMarks.taskId, id), eq(recurringMarks.onDate, date)));
}

/** Ngày muộn nhất đánh dấu được: hôm nay theo UTC cộng một ngày. */
export const latestMarkDate = (now: Date = new Date()): string => addDays(now.toISOString().slice(0, 10), 1);
