import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Change, SaveResult } from '../domain/changes';
import { createQueue, type QueueDeps } from './queue';

const status = (id: string, value: 'done' | 'todo' = 'done'): Change => ({ op: 'patch', id, fields: { status: value } });
const name = (id: string, value: string): Change => ({ op: 'patch', id, fields: { name: value } });

/** Hàng đợi với đường gửi điều khiển được. */
function setup() {
  const calls: { changes: Change[]; keepalive: boolean; ok: () => Promise<void>; fail: () => Promise<void> }[] = [];
  const onSaved = vi.fn<(result: SaveResult, changes: Change[]) => void>();
  const onFailed = vi.fn();
  const queue = createQueue({
    send: (changes, options) =>
      new Promise<SaveResult>((resolve, reject) => {
        const settle = async (run: () => void) => {
          run();
          await vi.advanceTimersByTimeAsync(0);
        };
        calls.push({
          changes,
          keepalive: !!options?.keepalive,
          ok: () => settle(() => resolve({ moved: [] })),
          fail: () => settle(() => reject(new Error('mạng'))),
        });
      }),
    onSaved,
    onFailed,
  });
  return { queue, calls, onSaved, onFailed };
}
const wait = (ms: number) => vi.advanceTimersByTimeAsync(ms);

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

describe('lúc gửi', () => {
  it('gửi sau đúng 5 giây không thao tác thêm', async () => {
    const { queue, calls } = setup();
    void queue.push([status('a')]);
    expect(queue.status()).toMatchObject({ state: 'pending', count: 1, dueAt: Date.now() + 5000 });
    await wait(4999);
    expect(calls).toHaveLength(0);
    await wait(1);
    expect(calls[0].changes).toEqual([status('a')]);
    expect(queue.status().state).toBe('saving');
    await calls[0].ok();
    expect(queue.status()).toEqual({ state: 'saved', count: 0, dueAt: null });
  });

  it('thao tác mới thì đếm lại', async () => {
    const { queue, calls } = setup();
    void queue.push([status('a')]);
    await wait(3000);
    void queue.push([status('b')]);
    await wait(4999);
    expect(calls).toHaveLength(0);
    await wait(1);
    expect(calls[0].changes).toHaveLength(2);
  });

  it('thao tác liên tục vẫn gửi sau tối đa 30 giây từ thay đổi cũ nhất', async () => {
    const { queue, calls } = setup();
    for (let i = 0; i < 10; i++) {
      void queue.push([status(`m${i}`)]);
      await wait(2999);
    }
    expect(calls).toHaveLength(0);
    void queue.push([status('cuoi')]);
    await wait(30000 - 29990);
    expect(calls[0].changes).toHaveLength(11);
  });

  it('gộp thay đổi cùng một mục, giá trị sau thắng', async () => {
    const { queue, calls } = setup();
    void queue.push([status('a', 'done')]);
    void queue.push([status('a', 'todo'), { op: 'patch', id: 'a', fields: { urgent: true } }]);
    expect(queue.status().count).toBe(1);
    await wait(5000);
    expect(calls[0].changes).toEqual([{ op: 'patch', id: 'a', fields: { status: 'todo', urgent: true } }]);
  });

  it('move đứng trước patch, move sau thay move trước của cùng mục', async () => {
    const { queue, calls } = setup();
    void queue.push([status('a')]);
    void queue.push([{ op: 'move', id: 'a', parentId: 'x' }]);
    void queue.push([{ op: 'move', id: 'a', parentId: 'y' }]);
    await wait(5000);
    expect(calls[0].changes).toEqual([{ op: 'move', id: 'a', parentId: 'y' }, status('a')]);
  });

  it('thay đổi chữ gửi ngay, kèm mọi thay đổi đang chờ', async () => {
    const { queue, calls } = setup();
    void queue.push([status('a')]);
    const saved = queue.push([name('b', 'Mới')]);
    expect(calls[0].changes).toHaveLength(2);
    await calls[0].ok();
    await expect(saved).resolves.toBe(true);
  });

  it('flush gửi ngay, có thể yêu cầu keepalive', async () => {
    const { queue, calls } = setup();
    void queue.push([status('a')]);
    void queue.flush({ keepalive: true });
    expect(calls[0].keepalive).toBe(true);
  });

  it('flush khi không có gì thì không gửi', async () => {
    const { queue, calls } = setup();
    await expect(queue.flush()).resolves.toBe(true);
    expect(calls).toHaveLength(0);
  });

  it('hơn 500 thay đổi thì chia gói theo thứ tự', async () => {
    const { queue, calls } = setup();
    void queue.push(Array.from({ length: 1001 }, (_, i) => status(`m${i}`)));
    await wait(5000);
    await calls[0].ok();
    await calls[1].ok();
    await calls[2].ok();
    expect(calls.map((c) => c.changes.length)).toEqual([500, 500, 1]);
    expect(queue.status().state).toBe('saved');
  });
});

describe('trong lúc đang gửi', () => {
  it('thay đổi mới nằm ở gói sau, không mất', async () => {
    const { queue, calls, onSaved } = setup();
    void queue.push([status('a')]);
    await wait(5000);
    void queue.push([status('b')]);
    expect(calls).toHaveLength(1);
    await calls[0].ok();
    expect(onSaved).toHaveBeenCalledOnce();
    expect(queue.status()).toMatchObject({ state: 'pending', count: 1 });
    await wait(5000);
    expect(calls[1].changes).toEqual([status('b')]);
  });

  it('chữ lưu khi gói trước chưa xong thì gửi ngay sau đó', async () => {
    const { queue, calls } = setup();
    void queue.push([status('a')]);
    await wait(5000);
    const saved = queue.push([name('b', 'Mới')]);
    await calls[0].ok();
    expect(calls[1].changes).toEqual([name('b', 'Mới')]);
    await calls[1].ok();
    await expect(saved).resolves.toBe(true);
  });
});

describe('lỗi', () => {
  it('bỏ cả hàng chờ, báo lỗi, không tự gửi lại', async () => {
    const { queue, calls, onFailed } = setup();
    void queue.push([status('a')]);
    await wait(5000);
    const later = queue.push([status('b')]);
    await calls[0].fail();
    await expect(later).resolves.toBe(false);
    expect(onFailed).toHaveBeenCalledOnce();
    expect(queue.status()).toEqual({ state: 'error', count: 0, dueAt: null });
    await wait(60000);
    expect(calls).toHaveLength(1);
  });

  it('thao tác sau lỗi vẫn gửi bình thường', async () => {
    const { queue, calls } = setup();
    const failed = queue.push([name('a', 'x')]);
    await calls[0].fail();
    await expect(failed).resolves.toBe(false);
    const saved = queue.push([name('a', 'y')]);
    await calls[1].ok();
    await expect(saved).resolves.toBe(true);
    expect(queue.status().state).toBe('saved');
  });

  it('báo cho người nghe khi trạng thái đổi; clear bỏ mọi thứ', async () => {
    const { queue, calls } = setup();
    const listener = vi.fn();
    const stop = queue.subscribe(listener);
    void queue.push([status('a')]);
    expect(listener).toHaveBeenCalled();
    queue.clear();
    await wait(60000);
    expect(calls).toHaveLength(0);
    expect(queue.status().state).toBe('saved');
    stop();
  });
});

describe('tạm dừng khi hết phiên', () => {
  const expired = new Error('hết phiên');
  const setup = () => {
    const send = vi.fn<QueueDeps['send']>().mockRejectedValueOnce(expired).mockResolvedValue({ moved: [] });
    const onFailed = vi.fn();
    const queue = createQueue({ send, onSaved: () => {}, onFailed, shouldPause: (e) => e === expired });
    return { send, onFailed, queue };
  };
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('giữ gói lỗi, gộp thay đổi mới, không tự gửi; resume thì gửi lại', async () => {
    const { send, onFailed, queue } = setup();
    const first = queue.push([{ op: 'patch', id: 'a', fields: { name: 'cũ', status: 'done' } }]);
    const second = queue.push([{ op: 'patch', id: 'a', fields: { name: 'mới', urgent: true } }]);
    const flushed = queue.flush();
    await vi.advanceTimersByTimeAsync(0);
    expect(queue.status()).toMatchObject({ state: 'paused', count: 1 });
    await vi.advanceTimersByTimeAsync(60000);
    expect(send).toHaveBeenCalledTimes(1);
    await expect(flushed).resolves.toBe(false);
    await expect(queue.flush()).resolves.toBe(false);

    queue.resume();
    await vi.advanceTimersByTimeAsync(0);
    expect(send.mock.calls[1][0]).toEqual([
      { op: 'patch', id: 'a', fields: { name: 'mới', status: 'done', urgent: true } },
    ]);
    await expect(first).resolves.toBe(true);
    await expect(second).resolves.toBe(true);
    expect(onFailed).not.toHaveBeenCalled();
    expect(queue.status().state).toBe('saved');
  });

  it('thay đổi thêm trong lúc dừng cũng chờ; chuyển cha vẫn gửi trước', async () => {
    const { send, queue } = setup();
    void queue.push([{ op: 'patch', id: 'a', fields: { name: 'x' } }]);
    await vi.advanceTimersByTimeAsync(0);
    void queue.push([{ op: 'move', id: 'b', parentId: 'c' }]);
    await vi.advanceTimersByTimeAsync(60000);
    expect(send).toHaveBeenCalledTimes(1);
    expect(queue.status()).toMatchObject({ state: 'paused', count: 2 });
    queue.resume();
    await vi.advanceTimersByTimeAsync(0);
    expect(send.mock.calls[1][0].map((c) => c.op)).toEqual(['move', 'patch']);
  });

  it('clear bỏ trạng thái dừng', async () => {
    const { queue } = setup();
    const pushed = queue.push([{ op: 'patch', id: 'a', fields: { name: 'x' } }]);
    await vi.advanceTimersByTimeAsync(0);
    queue.clear();
    await expect(pushed).resolves.toBe(false);
    expect(queue.status()).toMatchObject({ state: 'saved', count: 0 });
  });

  it('resume khi không dừng thì không làm gì', async () => {
    const { send, queue } = setup();
    queue.resume();
    await vi.advanceTimersByTimeAsync(60000);
    expect(send).not.toHaveBeenCalled();
  });
});
