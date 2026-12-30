/** Tự lưu một bản tài liệu: chờ người dùng ngừng sửa rồi gửi cả bản; mỗi lúc một lượt gửi. */
export type SaveState = 'saved' | 'pending' | 'saving' | 'error' | 'conflict';

interface Options {
  /** Lưu sau khi không sửa thêm khoảng này… */
  idleMs: number;
  /** …nhưng thay đổi cũ nhất không chờ quá khoảng này. */
  maxMs: number;
  save: (keepalive: boolean) => Promise<void>;
  /** Lỗi không gửi lại được: bản trên server đã khác. */
  isConflict: (error: unknown) => boolean;
}

export function createAutosave({ idleMs, maxMs, save, isConflict }: Options) {
  const listeners = new Set<() => void>();
  /** Số lần sửa; lượt gửi thành công chỉ sạch khi không có lần sửa nào sau đó. */
  let revision = 0;
  let saved = 0;
  let oldestAt: number | null = null;
  let lastAt = 0;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let sending: Promise<void> | null = null;
  let failed: 'error' | 'conflict' | null = null;
  let cause: unknown;

  const notify = () => listeners.forEach((listener) => listener());
  const dueAt = () => (oldestAt === null ? null : Math.min(lastAt + idleMs, oldestAt + maxMs));

  function schedule() {
    clearTimeout(timer);
    if (!sending && !failed && oldestAt !== null) {
      timer = setTimeout(() => void send(false), Math.max(0, dueAt()! - Date.now()));
    }
    notify();
  }

  function send(keepalive: boolean): Promise<void> {
    clearTimeout(timer);
    const sent = revision;
    failed = null;
    cause = undefined;
    oldestAt = null;
    const run = save(keepalive).then(
      () => {
        saved = sent;
        sending = null;
        schedule();
      },
      (error: unknown) => {
        sending = null;
        cause = error;
        failed = isConflict(error) ? 'conflict' : 'error';
        oldestAt = null;
        notify();
      },
    );
    sending = run;
    notify();
    return run;
  }

  return {
    touch() {
      revision++;
      if (failed === 'conflict') return;
      failed = null;
      lastAt = Date.now();
      oldestAt ??= lastAt;
      schedule();
    },
    /** Gửi ngay mọi thay đổi. `true` khi không còn gì chưa lưu. */
    async flush(keepalive = false): Promise<boolean> {
      if (sending) await sending;
      if (failed === 'conflict') return false;
      if (revision === saved) return true;
      await (sending ?? send(keepalive));
      return revision === saved;
    },
    /** Lỗi của lượt gửi gần nhất; `undefined` nếu lượt đó không hỏng. */
    cause: () => cause,
    stop() {
      clearTimeout(timer);
      oldestAt = null;
    },
    status(): { state: SaveState; dueAt: number | null } {
      const state: SaveState = sending ? 'saving' : (failed ?? (revision === saved ? 'saved' : 'pending'));
      return { state, dueAt: state === 'pending' ? dueAt() : null };
    },
    subscribe(listener: () => void): () => void {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}
