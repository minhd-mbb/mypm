/** Việc lặp lại và dấu đã làm. Gọi API trực tiếp, không qua hàng đợi tự lưu: màn hình chỉ đổi khi database đã nhận. */
import { create } from 'zustand';
import type { RecurringTask } from '../domain/recurrence';
import { Rejected } from '../sync/api';
import {
  createRecurring,
  deleteRecurring,
  fetchRecurring,
  markOccurrence,
  unmarkOccurrence,
  updateRecurring,
} from '../sync/recurringApi';

export type ActionResult = { ok: true } | { ok: false; error: string };

const FAILED = 'Chưa lưu được. Thử lại.';
/** Số lần thử tải nhiều nhất khi kết quả tải về đã cũ hơn một thao tác ghi. */
const LOAD_ATTEMPTS = 2;

/** Khóa của một dấu: `<mã việc>@<ngày>`. */
export const markKey = (taskId: string, date: string) => `${taskId}@${date}`;

/** Lần tải sau cùng thắng; thao tác ghi làm kết quả tải đang bay trở nên cũ. */
let loadSeq = 0;
let epoch = 0;

async function attempt(run: () => Promise<void>): Promise<ActionResult> {
  try {
    await run();
    epoch++;
    return { ok: true };
  } catch (error) {
    if (!(error instanceof Rejected)) console.warn('Không lưu được việc lặp lại.', error);
    return { ok: false, error: error instanceof Rejected ? error.message : FAILED };
  }
}

interface RecurringState {
  tasks: Record<string, RecurringTask>;
  /** Dấu trong khoảng ngày đang xem. */
  marks: Record<string, true>;
  range: { from: string; to: string } | null;
  /** Tải việc và dấu trong khoảng; lỗi thì giữ nguyên dữ liệu đang có. */
  load: (from: string, to: string) => Promise<void>;
  /** Việc chưa có trong store thì tạo, đã có thì sửa. */
  save: (task: RecurringTask) => Promise<ActionResult>;
  remove: (id: string) => Promise<ActionResult>;
  setMark: (id: string, date: string, done: boolean) => Promise<ActionResult>;
}

export const useRecurring = create<RecurringState>()((set, get) => ({
  tasks: {},
  marks: {},
  range: null,

  load: async (from, to) => {
    const seq = ++loadSeq;
    for (let tries = 0; tries < LOAD_ATTEMPTS; tries++) {
      const started = epoch;
      try {
        const { tasks, marks } = await fetchRecurring(from, to);
        if (seq !== loadSeq) return;
        if (epoch !== started) continue;
        set({
          tasks: Object.fromEntries(tasks.map((task) => [task.id, task])),
          marks: Object.fromEntries(
            Object.entries(marks).flatMap(([id, days]) => days.map((day) => [markKey(id, day), true as const])),
          ),
          range: { from, to },
        });
        return;
      } catch (error) {
        console.warn('Không tải được việc lặp lại.', error);
        return;
      }
    }
  },

  save: (task) => {
    const exists = Object.hasOwn(get().tasks, task.id);
    return attempt(async () => {
      const { id, ...fields } = task;
      const saved = exists ? await updateRecurring(id, fields) : await createRecurring(task);
      set((s) => ({ tasks: { ...s.tasks, [saved.id]: saved } }));
    });
  },

  remove: (id) =>
    attempt(async () => {
      await deleteRecurring(id);
      set((s) => {
        const { [id]: _removed, ...tasks } = s.tasks;
        const marks = Object.fromEntries(Object.entries(s.marks).filter(([key]) => !key.startsWith(`${id}@`)));
        return { tasks, marks };
      });
    }),

  setMark: (id, date, done) =>
    attempt(async () => {
      await (done ? markOccurrence(id, date) : unmarkOccurrence(id, date));
      set((s) => {
        const { [markKey(id, date)]: _gone, ...rest } = s.marks;
        return { marks: done ? { ...rest, [markKey(id, date)]: true } : rest };
      });
    }),
}));
