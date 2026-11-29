/** Hàng đợi ghi: gộp thay đổi, chọn lúc gửi, mỗi lúc chỉ một gói đang gửi. */
import { MAX_CHANGES, type Change, type SaveResult } from '../domain/changes';
import { isTextChange, SAVE_IDLE_MS, SAVE_MAX_MS } from './policy';

export interface SendOptions {
  /** Cho phép trình duyệt gửi tiếp khi trang đang đóng. */
  keepalive?: boolean;
}

export interface QueueDeps {
  send: (changes: Change[], options?: SendOptions) => Promise<SaveResult>;
  onSaved: (result: SaveResult, changes: Change[]) => void;
  onFailed: (error: unknown) => void;
  /** Lỗi gỡ được (hết phiên): giữ thay đổi và dừng gửi tới khi `resume`. */
  shouldPause?: (error: unknown) => boolean;
}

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
  let paused = false;
  /** Gửi ngay khi rảnh, không đợi hết thời gian chờ. */
  let immediate = false;
  let keepalive = false;
  let oldestAt: number | null = null;
  let lastAt = 0;
  let timer: ReturnType<typeof setTimeout> | undefined;
  /** Tăng khi `clear`, để bỏ qua kết quả của gói đã bị bỏ. */
  let generation = 0;

  const notify = () => listeners.forEach((listener) => listener());
  const dueAt = () => (oldestAt === null ? null : Math.min(lastAt + SAVE_IDLE_MS, oldestAt + SAVE_MAX_MS));
  const settle = (waiters: Waiter[], saved: boolean) => waiters.forEach(({ resolve }) => resolve(saved));
  const wait = (list: Waiter[], flush: boolean) => new Promise<boolean>((resolve) => list.push({ resolve, flush }));

  const reset = () => {
    clearTimeout(timer);
    pending.clear();
    oldestAt = null;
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
    // Chuyển cha đứng trước: API cấp số trước khi ghi các trường khác.
    const ordered = [...pending.entries()].sort(([, a], [, b]) => Number(b.op === 'move') - Number(a.op === 'move'));
    const batch = ordered.slice(0, MAX_CHANGES);
    batch.forEach(([key]) => pending.delete(key));
    const options = { keepalive };
    if (pending.size === 0) {
      sending = [...sending, ...waiting];
      waiting = [];
      oldestAt = null;
      immediate = false;
      keepalive = false;
    } else {
      immediate = true;
    }
    inFlight = true;
    const started = generation;
    notify();
    const changes = batch.map(([, change]) => change);
    try {
      const result = await send(changes, options);
      if (started !== generation) return;
      inFlight = false;
      onSaved(result, changes);
      const done = sending;
      sending = [];
      settle(done, true);
      schedule();
    } catch (error) {
      if (started !== generation) return;
      if (shouldPause?.(error)) return pause(batch);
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
  function pause(batch: [string, Change][]) {
    const newer = [...pending.values()];
    pending.clear();
    batch.forEach(([key, change]) => pending.set(key, change));
    newer.forEach(merge);
    inFlight = false;
    paused = true;
    immediate = false;
    keepalive = false;
    lastAt = Date.now();
    oldestAt ??= lastAt;
    const all = [...sending, ...waiting];
    sending = [];
    waiting = all.filter((waiter) => !waiter.flush);
    settle(all.filter((waiter) => waiter.flush), false);
    notify();
  }

  function merge(change: Change) {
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
    push(changes: Change[]): Promise<boolean> {
      if (changes.length === 0) return Promise.resolve(true);
      changes.forEach(merge);
      lastAt = Date.now();
      oldestAt ??= lastAt;
      failed = false;
      if (changes.some(isTextChange)) immediate = true;
      const saved = wait(waiting, false);
      schedule();
      return saved;
    },
    /** Gửi ngay mọi thứ đang chờ. */
    flush(options: SendOptions = {}): Promise<boolean> {
      if (pending.size === 0 && !inFlight) return Promise.resolve(true);
      if (paused) return Promise.resolve(false);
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
      const idle = paused ? 'paused' : pending.size > 0 ? 'pending' : failed ? 'error' : 'saved';
      const state = inFlight ? 'saving' : idle;
      return { state, count: pending.size, dueAt: inFlight || paused ? null : dueAt() };
    },
  };
}

export type Queue = ReturnType<typeof createQueue>;
