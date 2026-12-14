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
    const queue = createQueue({ send, onSaved: () => {}, onFailed, shouldPause: (e) => (e === expired ? 'auth' : false) });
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

const create = (id: string, parentId = 'p', rank = 1): Change => ({ op: 'create', id, parentId, name: 'Mới', rank });
const slow = { slow: true };

describe('thay đổi chờ lâu (Mindmap)', () => {
  it('gửi sau 15 giây, tên không gửi ngay', async () => {
    const { queue, calls } = setup();
    void queue.push([create('n1')], slow);
    void queue.push([name('n1', 'Ý')], slow);
    await wait(14999);
    expect(calls).toHaveLength(0);
    await wait(1);
    expect(calls[0].changes).toHaveLength(2);
  });

  it('sửa liên tục vẫn gửi sau 60 giây', async () => {
    const { queue, calls } = setup();
    for (let i = 0; i < 6; i++) {
      void queue.push([name('a', `t${i}`)], slow);
      await wait(9999);
    }
    expect(calls).toHaveLength(0);
    await wait(60000 - 6 * 9999);
    expect(calls).toHaveLength(1);
  });

  it('có cả thay đổi thường thì gửi theo hạn sớm hơn, cùng một gói', async () => {
    const { queue, calls } = setup();
    void queue.push([create('n1')], slow);
    void queue.push([status('a')]);
    await wait(5000);
    expect(calls[0].changes).toHaveLength(2);
  });

  it('create đứng trước move rồi mới tới patch, cha trước con', async () => {
    const { queue, calls } = setup();
    void queue.push([status('a')], slow);
    void queue.push([{ op: 'move', id: 'a', parentId: 'n1' }], slow);
    void queue.push([create('n1'), create('n2', 'n1')], slow);
    void queue.flush();
    expect(calls[0].changes.map((c) => `${c.op}:${c.id}`)).toEqual(['create:n1', 'create:n2', 'move:a', 'patch:a']);
  });

  it('xóa mục chưa gửi: bỏ cả nhánh chưa gửi, không gửi delete', async () => {
    const { queue, calls } = setup();
    const made = queue.push([create('n1'), create('n2', 'n1')], slow);
    void queue.push([name('n2', 'x'), { op: 'move', id: 'n2', parentId: 'n1' }], slow);
    void queue.push([{ op: 'delete', id: 'n1' }]);
    expect(queue.status()).toEqual({ state: 'saved', count: 0, dueAt: null });
    await expect(made).resolves.toBe(true);
    await wait(60000);
    expect(calls).toHaveLength(0);
  });

  it('mục có sẵn đã chuyển vào node bị xóa trước khi gửi thì gửi delete cho mục đó', async () => {
    const { queue, calls } = setup();
    void queue.push([create('n1')], slow);
    void queue.push([status('cu'), { op: 'move', id: 'cu', parentId: 'n1' }], slow);
    void queue.push([{ op: 'delete', id: 'n1' }]);
    void queue.flush();
    expect(calls[0].changes).toEqual([{ op: 'delete', id: 'cu' }]);
  });
});

describe('mất mạng khi có node mới', () => {
  const offline = new Error('mạng');
  const setup = () => {
    const send = vi.fn<QueueDeps['send']>().mockRejectedValueOnce(offline).mockResolvedValue({ moved: [] });
    const onFailed = vi.fn();
    const queue = createQueue({ send, onSaved: () => {}, onFailed, shouldPause: (e) => (e === offline ? 'offline' : false) });
    return { send, onFailed, queue };
  };
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('giữ thay đổi, báo lỗi; thay đổi kế tiếp thì gửi lại', async () => {
    const { send, onFailed, queue } = setup();
    void queue.push([create('n1')], slow);
    await vi.advanceTimersByTimeAsync(15000);
    expect(queue.status()).toMatchObject({ state: 'error', count: 1 });
    await vi.advanceTimersByTimeAsync(120000);
    expect(send).toHaveBeenCalledTimes(1);
    void queue.push([name('n1', 'x')], slow);
    await vi.advanceTimersByTimeAsync(15000);
    expect(send.mock.calls[1][0].map((c) => c.op)).toEqual(['create', 'patch']);
    expect(onFailed).not.toHaveBeenCalled();
    expect(queue.status().state).toBe('saved');
  });

  it('flush thì gửi lại ngay', async () => {
    const { send, queue } = setup();
    void queue.push([create('n1')], slow);
    await vi.advanceTimersByTimeAsync(15000);
    await expect(queue.flush()).resolves.toBe(true);
    expect(send).toHaveBeenCalledTimes(2);
  });

  it('create đã từng gửi mà bị xóa thì vẫn gửi cả create và delete (server có thể đã nhận)', async () => {
    const { send, queue } = setup();
    void queue.push([create('n1')], slow);
    await vi.advanceTimersByTimeAsync(15000);
    void queue.push([{ op: 'delete', id: 'n1' }]);
    await queue.flush();
    expect(send.mock.calls[1][0].map((c) => c.op)).toEqual(['create', 'delete']);
  });
});
