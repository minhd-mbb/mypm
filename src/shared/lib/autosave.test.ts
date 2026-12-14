import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createAutosave } from './autosave';

const CONFLICT = new Error('cũ');
function setup() {
  const calls: { keepalive: boolean; ok: () => Promise<void>; fail: (e?: Error) => Promise<void> }[] = [];
  const saver = createAutosave({
    idleMs: 15000,
    maxMs: 60000,
    isConflict: (e) => e === CONFLICT,
    save: (keepalive) =>
      new Promise<void>((resolve, reject) => {
        const settle = async (run: () => void) => {
          run();
          await vi.advanceTimersByTimeAsync(0);
        };
        calls.push({ keepalive, ok: () => settle(resolve), fail: (e = new Error('mạng')) => settle(() => reject(e)) });
      }),
  });
  return { saver, calls };
}
const wait = (ms: number) => vi.advanceTimersByTimeAsync(ms);
beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

describe('createAutosave', () => {
  it('lưu sau 15 giây không sửa thêm', async () => {
    const { saver, calls } = setup();
    saver.touch();
    expect(saver.status()).toEqual({ state: 'pending', dueAt: Date.now() + 15000 });
    await wait(14999);
    expect(calls).toHaveLength(0);
    await wait(1);
    expect(saver.status().state).toBe('saving');
    await calls[0].ok();
    expect(saver.status()).toEqual({ state: 'saved', dueAt: null });
  });

  it('sửa liên tục vẫn lưu sau 60 giây', async () => {
    const { saver, calls } = setup();
    for (let i = 0; i < 6; i++) {
      saver.touch();
      await wait(9999);
    }
    expect(calls).toHaveLength(0);
    await wait(60000 - 6 * 9999);
    expect(calls).toHaveLength(1);
  });

  it('sửa trong lúc đang lưu thì lưu thêm lượt sau', async () => {
    const { saver, calls } = setup();
    saver.touch();
    await wait(15000);
    saver.touch();
    await calls[0].ok();
    expect(saver.status().state).toBe('pending');
    await wait(15000);
    expect(calls).toHaveLength(2);
  });

  it('flush lưu ngay; không có gì thì không gọi', async () => {
    const { saver, calls } = setup();
    await expect(saver.flush()).resolves.toBe(true);
    expect(calls).toHaveLength(0);
    saver.touch();
    const flushed = saver.flush(true);
    expect(calls[0].keepalive).toBe(true);
    await calls[0].ok();
    await expect(flushed).resolves.toBe(true);
  });

  it('flush trong lúc đang lưu chờ cả thay đổi mới', async () => {
    const { saver, calls } = setup();
    saver.touch();
    await wait(15000);
    saver.touch();
    const flushed = saver.flush();
    await calls[0].ok();
    expect(calls).toHaveLength(2);
    await calls[1].ok();
    await expect(flushed).resolves.toBe(true);
  });

  it('lỗi thì giữ thay đổi, thử lại ở lần sửa hoặc flush sau', async () => {
    const { saver, calls } = setup();
    saver.touch();
    await wait(15000);
    await calls[0].fail();
    expect(saver.status().state).toBe('error');
    await wait(120000);
    expect(calls).toHaveLength(1);
    const flushed = saver.flush();
    await calls[1].ok();
    await expect(flushed).resolves.toBe(true);
  });

  it('conflict thì dừng hẳn', async () => {
    const { saver, calls } = setup();
    saver.touch();
    await wait(15000);
    await calls[0].fail(CONFLICT);
    expect(saver.status().state).toBe('conflict');
    saver.touch();
    await expect(saver.flush()).resolves.toBe(false);
    await wait(120000);
    expect(calls).toHaveLength(1);
  });

  it('stop bỏ hẹn giờ', async () => {
    const { saver, calls } = setup();
    saver.touch();
    saver.stop();
    await wait(60000);
    expect(calls).toHaveLength(0);
  });
});
