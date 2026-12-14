/** Hàng đợi ghi: gộp thay đổi, chọn lúc gửi, mỗi lúc chỉ một gói đang gửi. */
import { MAX_CHANGES, type Change, type SaveResult } from '../domain/changes';
import { isTextChange, MINDMAP_IDLE_MS, MINDMAP_MAX_MS, SAVE_IDLE_MS, SAVE_MAX_MS } from './policy';

export interface SendOptions {
  /** Cho phép trình duyệt gửi tiếp khi trang đang đóng. */
  keepalive?: boolean;
}

export interface QueueDeps {
  send: (changes: Change[], options?: SendOptions) => Promise<SaveResult>;
  onSaved: (result: SaveResult, changes: Change[]) => void;
  onFailed: (error: unknown) => void;
  /**
   * Lỗi gỡ được, giữ thay đổi. `auth` (hết phiên): dừng tới khi `resume`. `offline`: thay đổi mới hoặc `flush`
   * thì gửi lại.
   */
  shouldPause?: (error: unknown, changes: Change[]) => 'auth' | 'offline' | false;
}

export interface PushOptions {
  /** Thao tác Mindmap: chờ lâu hơn, đổi tên không gửi ngay. */
  slow?: boolean;
}

/** Hạn gửi của một nhóm thay đổi. */
interface Clock {
  idle: number;
  max: number;
  oldestAt: number | null;
  lastAt: number;
}

const RANK: Record<Change['op'], number> = { create: 0, move: 1, patch: 2, delete: 2 };

export interface QueueStatus {
  state: 'saved' | 'pending' | 'saving' | 'paused' | 'error';
  /** Số thay đổi đang chờ gửi. */
  count: number;
  /** Thời điểm dự kiến gửi, theo `Date.now()`. */
  dueAt: number | null;
}

/** `flush`: người gọi `flush` cần biết ngay khi không gửi được; người gọi `push` chờ tới lúc gửi được. */
interface Waiter {
  resolve: (saved: boolean) => void;
  flush: boolean;
}

export function createQueue({ send, onSaved, onFailed, shouldPause }: QueueDeps) {
  const pending = new Map<string, Change>();
  const listeners = new Set<() => void>();
  let waiting: Waiter[] = [];
  let sending: Waiter[] = [];
  let inFlight = false;
  let failed = false;
  let paused: 'auth' | 'offline' | false = false;
  /** Gửi ngay khi rảnh, không đợi hết thời gian chờ. */
  let immediate = false;
  let keepalive = false;
  const fast: Clock = { idle: SAVE_IDLE_MS, max: SAVE_MAX_MS, oldestAt: null, lastAt: 0 };
  const slow: Clock = { idle: MINDMAP_IDLE_MS, max: MINDMAP_MAX_MS, oldestAt: null, lastAt: 0 };
  /** Mã của `create` đã từng gửi: server có thể đã nhận, không được tự bỏ. */
  const attempted = new Set<string>();
  let timer: ReturnType<typeof setTimeout> | undefined;
  /** Tăng khi `clear`, để bỏ qua kết quả của gói đã bị bỏ. */
  let generation = 0;

  const notify = () => listeners.forEach((listener) => listener());
  const dueAt = () => {
    const due = [fast, slow].flatMap((c) => (c.oldestAt === null ? [] : [Math.min(c.lastAt + c.idle, c.oldestAt + c.max)]));
    return due.length ? Math.min(...due) : null;
  };
  const touch = (clock: Clock) => {
    clock.lastAt = Date.now();
    clock.oldestAt ??= clock.lastAt;
  };
  const stopClocks = () => {
    fast.oldestAt = null;
    slow.oldestAt = null;
  };
  const settle = (waiters: Waiter[], saved: boolean) => waiters.forEach(({ resolve }) => resolve(saved));
  const wait = (list: Waiter[], flush: boolean) => new Promise<boolean>((resolve) => list.push({ resolve, flush }));

  const reset = () => {
    clearTimeout(timer);
    pending.clear();
    stopClocks();
    immediate = false;
    keepalive = false;
  };

  function schedule() {
    clearTimeout(timer);
    if (!inFlight && !paused && pending.size > 0) {
      if (immediate) {
        void sendNext();
        return;
      }
      timer = setTimeout(() => void sendNext(), Math.max(0, dueAt()! - Date.now()));
    }
    notify();
  }

  async function sendNext() {
    if (inFlight || paused || pending.size === 0) return;
    clearTimeout(timer);
    // Tạo đứng trước (cha trước con, theo thứ tự đưa vào), rồi chuyển cha: API cấp số trước khi ghi trường khác.
    const ordered = [...pending.entries()].sort(([, a], [, b]) => RANK[a.op] - RANK[b.op]);
    const batch = ordered.slice(0, MAX_CHANGES);
    batch.forEach(([key]) => pending.delete(key));
    const options = { keepalive };
    if (pending.size === 0) {
      sending = [...sending, ...waiting];
      waiting = [];
      stopClocks();
      immediate = false;
      keepalive = false;
    } else {
      immediate = true;
    }
    inFlight = true;
    const started = generation;
    notify();
    const changes = batch.map(([, change]) => change);
    for (const change of changes) if (change.op === 'create') attempted.add(change.id);
    try {
      const result = await send(changes, options);
      if (started !== generation) return;
      inFlight = false;
      for (const change of changes) if (change.op === 'create') attempted.delete(change.id);
      onSaved(result, changes);
      const done = sending;
      sending = [];
      settle(done, true);
      schedule();
    } catch (error) {
      if (started !== generation) return;
      const reason = shouldPause?.(error, changes);
      if (reason) return pause(batch, reason);
      // Thay đổi đang chờ có thể dựa trên gói lỗi nên bỏ cùng; không tự gửi lại.
      const lost = [...sending, ...waiting];
      sending = [];
      waiting = [];
      inFlight = false;
      failed = true;
      reset();
      onFailed(error);
      settle(lost, false);
      notify();
    }
  }

  /** Trả gói chưa gửi được về đầu hàng; thay đổi mới hơn đè lên nó. */
  function pause(batch: [string, Change][], reason: 'auth' | 'offline') {
    const newer = [...pending.values()];
    pending.clear();
    batch.forEach(([key, change]) => pending.set(key, change));
    newer.forEach(merge);
    inFlight = false;
    paused = reason;
    immediate = false;
    keepalive = false;
    touch(slow);
    const all = [...sending, ...waiting];
    sending = [];
    waiting = all.filter((waiter) => !waiter.flush);
    settle(all.filter((waiter) => waiter.flush), false);
    notify();
  }

  /** Xóa mục còn chưa gửi: bỏ cả nhánh chưa gửi; mục có sẵn đã chuyển vào đó thì phải xóa thật. */
  function dropUnsent(id: string) {
    const gone = new Set([id]);
    const moved = new Set<string>();
    for (let grew = true; grew; ) {
      grew = false;
      for (const change of pending.values()) {
        if ((change.op === 'create' || change.op === 'move') && gone.has(change.parentId) && !gone.has(change.id)) {
          gone.add(change.id);
          if (change.op === 'move') moved.add(change.id);
          grew = true;
        }
      }
    }
    for (const [key, change] of [...pending]) if (gone.has(change.id)) pending.delete(key);
    for (const other of moved) pending.set(`delete:${other}`, { op: 'delete', id: other });
  }

  function merge(change: Change) {
    if (change.op === 'delete' && pending.has(`create:${change.id}`) && !attempted.has(change.id)) {
      dropUnsent(change.id);
      return;
    }
    const key = `${change.op}:${change.id}`;
    const previous = pending.get(key);
    if (change.op === 'patch' && previous?.op === 'patch') {
      pending.set(key, { ...change, fields: { ...previous.fields, ...change.fields } });
    } else {
      pending.set(key, change);
    }
  }

  return {
    /** Đưa thay đổi vào hàng. Kết quả `true` khi chúng đã được lưu. */
    push(changes: Change[], options: PushOptions = {}): Promise<boolean> {
      if (changes.length === 0) return Promise.resolve(true);
      changes.forEach(merge);
      failed = false;
      if (paused === 'offline') paused = false;
      const saved = wait(waiting, false);
      // Thay đổi vừa đưa vào triệt tiêu hết phần chưa gửi: không còn gì để chờ.
      if (pending.size === 0 && !inFlight) {
        stopClocks();
        const done = waiting;
        waiting = [];
        settle(done, true);
        notify();
        return saved;
      }
      touch(options.slow ? slow : fast);
      if (!options.slow && changes.some(isTextChange)) immediate = true;
      schedule();
      return saved;
    },
    /** Gửi ngay mọi thứ đang chờ. */
    flush(options: SendOptions = {}): Promise<boolean> {
      if (pending.size === 0 && !inFlight) return Promise.resolve(true);
      if (paused === 'auth') return Promise.resolve(false);
      paused = false;
      if (pending.size > 0) {
        immediate = true;
        keepalive = !!options.keepalive;
      }
      const saved = wait(pending.size > 0 ? waiting : sending, true);
      schedule();
      return saved;
    },
    /** Gửi tiếp sau khi hết lý do dừng. */
    resume() {
      if (!paused) return;
      paused = false;
      immediate = true;
      schedule();
    },
    clear() {
      generation++;
      paused = false;
      const lost = [...sending, ...waiting];
      sending = [];
      waiting = [];
      inFlight = false;
      failed = false;
      attempted.clear();
      reset();
      settle(lost, false);
      notify();
    },
    /** Thay đổi đang chờ gửi. */
    changes: (): Change[] => [...pending.values()],
    subscribe(listener: () => void): () => void {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    status(): QueueStatus {
      const idle =
        paused === 'auth' ? 'paused' : paused ? 'error' : pending.size > 0 ? 'pending' : failed ? 'error' : 'saved';
      const state = inFlight ? 'saving' : idle;
      return { state, count: pending.size, dueAt: inFlight || paused ? null : dueAt() };
    },
  };
}

export type Queue = ReturnType<typeof createQueue>;
