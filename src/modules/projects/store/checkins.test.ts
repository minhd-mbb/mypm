import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { resetStore, type FakeApi } from '../../../test/api';
import { useCheckins } from './checkins';
import { useCheckinToday } from './useCheckinToday';

const LEAF = 's1-p1-e1-t1-u1';
const OTHER = 's1-p1-e1-t1-u2';
let api: FakeApi;
const counts = () => useCheckins.getState().counts;
const now = () => new Date().toISOString();
const yesterday = () => new Date(Date.now() - 36 * 3_600_000).toISOString();

beforeEach(() => {
  api = resetStore();
  useCheckins.setState({ counts: {} });
});
afterEach(() => vi.useRealTimers());

describe('loadToday', () => {
  it('đặt số lần theo mục từ đầu ngày', async () => {
    api.checkins.push({ id: 1, itemId: LEAF, at: now(), note: '' }, { id: 2, itemId: LEAF, at: now(), note: '' });
    api.checkins.push({ id: 3, itemId: OTHER, at: yesterday(), note: '' });
    await useCheckins.getState().loadToday();
    expect(counts()).toEqual({ [LEAF]: 2 });
  });

  it('lỗi thì giữ nguyên số đang có và không ném', async () => {
    useCheckins.setState({ counts: { [LEAF]: 3 } });
    api.failReads = true;
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    await expect(useCheckins.getState().loadToday()).resolves.toBeUndefined();
    expect(counts()).toEqual({ [LEAF]: 3 });
  });
});

describe('checkIn', () => {
  it('tăng số lần chỉ sau khi API nhận', async () => {
    let release = () => {};
    api.checkinHold = new Promise((resolve) => (release = resolve));
    const pending = useCheckins.getState().checkIn(LEAF, 'Xong');
    await vi.waitFor(() => expect(api.checkinPosts).toHaveLength(1));
    expect(counts()).toEqual({});
    release();
    expect(await pending).toEqual({ ok: true });
    expect(counts()).toEqual({ [LEAF]: 1 });
    await useCheckins.getState().checkIn(LEAF, '');
    expect(counts()).toEqual({ [LEAF]: 2 });
  });

  it('lỗi thì trả câu báo, không đổi số lần', async () => {
    api.failWrites = true;
    expect(await useCheckins.getState().checkIn(LEAF, '')).toEqual({ ok: false, error: 'Chưa lưu được. Thử lại.' });
    expect(counts()).toEqual({});
  });

  it('API từ chối kèm lý do thì trả đúng lý do', async () => {
    api.createError = 'Mục không còn tồn tại.';
    expect(await useCheckins.getState().checkIn(LEAF, '')).toEqual({ ok: false, error: 'Mục không còn tồn tại.' });
  });

  it('gọi liền hai lần cho một mục chỉ gửi một yêu cầu', async () => {
    let release = () => {};
    api.checkinHold = new Promise((resolve) => (release = resolve));
    const first = useCheckins.getState().checkIn(LEAF, 'a');
    const second = useCheckins.getState().checkIn(LEAF, 'a');
    release();
    await Promise.all([first, second]);
    expect(api.checkinPosts).toHaveLength(1);
    expect(counts()).toEqual({ [LEAF]: 1 });
  });

  it('hai mục khác nhau không chặn nhau', async () => {
    await Promise.all([useCheckins.getState().checkIn(LEAF, ''), useCheckins.getState().checkIn(OTHER, '')]);
    expect(counts()).toEqual({ [LEAF]: 1, [OTHER]: 1 });
  });

  it('kết quả tải về cũ hơn lần check-in vừa xong thì không đè mất lần đó', async () => {
    let release = () => {};
    const slow = new Promise<void>((resolve) => (release = resolve));
    const original = fetch;
    vi.stubGlobal('fetch', async (url: string, init?: RequestInit) => {
      if (url.startsWith('/api/checkins/today')) {
        const response = await original(url, init);
        await slow;
        return response;
      }
      return original(url, init);
    });
    const loading = useCheckins.getState().loadToday();
    await vi.waitFor(() => expect(api.checkinTodayReads).toBe(1));
    await useCheckins.getState().checkIn(LEAF, '');
    release();
    await loading;
    expect(counts()).toEqual({ [LEAF]: 1 });
  });
});

describe('removed', () => {
  it('xóa dòng của hôm nay thì giảm số lần, về 0 thì bỏ khóa', () => {
    useCheckins.setState({ counts: { [LEAF]: 2 } });
    useCheckins.getState().removed(LEAF, now());
    expect(counts()).toEqual({ [LEAF]: 1 });
    useCheckins.getState().removed(LEAF, now());
    expect(counts()).toEqual({});
  });

  it('dòng của ngày khác hoặc mục chưa có số thì không đổi gì', () => {
    useCheckins.setState({ counts: { [LEAF]: 1 } });
    useCheckins.getState().removed(LEAF, yesterday());
    useCheckins.getState().removed(OTHER, now());
    expect(counts()).toEqual({ [LEAF]: 1 });
  });
});

describe('useCheckinToday', () => {
  it('tải khi gắn, tải lại khi tab hiện lại, đặt lại khi qua nửa đêm', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'Date'] });
    vi.setSystemTime(new Date(2026, 11, 2, 23, 59, 0));
    api.checkins.push({ id: 1, itemId: LEAF, at: now(), note: '' });
    const { unmount } = renderHook(() => useCheckinToday());
    await act(() => vi.advanceTimersByTimeAsync(10));
    expect(counts()).toEqual({ [LEAF]: 1 });
    expect(api.checkinTodayReads).toBe(1);

    await act(async () => {
      document.dispatchEvent(new Event('visibilitychange'));
    });
    expect(api.checkinTodayReads).toBe(2);

    // Qua nửa đêm: ngày mới chưa có check-in nào.
    await act(() => vi.advanceTimersByTimeAsync(61_000));
    expect(counts()).toEqual({});
    expect(api.checkinTodayReads).toBe(3);

    unmount();
    await act(() => vi.advanceTimersByTimeAsync(24 * 3_600_000));
    expect(api.checkinTodayReads).toBe(3);
  });
});
