import { beforeEach, describe, expect, it, vi } from 'vitest';
import { resetStore, type FakeApi } from '../../../test/api';
import { deleteCheckIn, fetchHistory, fetchTodayCounts, postCheckIn } from './checkinApi';
import { Rejected } from './api';

const LEAF = 's1-p1-e1-t1-u1';
let api: FakeApi;
const hoursAgo = (hours: number) => new Date(Date.now() - hours * 3_600_000).toISOString();

beforeEach(() => {
  api = resetStore();
});

describe('fetchTodayCounts', () => {
  it('trả số lần theo mục từ giờ đã nêu', async () => {
    api.checkins.push({ id: 1, itemId: LEAF, at: hoursAgo(1), note: '' }, { id: 2, itemId: LEAF, at: hoursAgo(30), note: '' });
    expect(await fetchTodayCounts(hoursAgo(5))).toEqual({ [LEAF]: 1 });
  });

  it.each([
    ['không phải đối tượng', { counts: [] }],
    ['số âm', { counts: { [LEAF]: -1 } }],
    ['số lẻ', { counts: { [LEAF]: 1.5 } }],
    ['số dạng chữ', { counts: { [LEAF]: '1' } }],
    ['mã mục sai dạng', { counts: { 'Mã Lạ': 1 } }],
    ['thiếu counts', {}],
  ])('phản hồi %s thì ném lỗi', async (_, body) => {
    vi.stubGlobal('fetch', async () => new Response(JSON.stringify(body)));
    await expect(fetchTodayCounts(hoursAgo(1))).rejects.toThrow();
  });

  it('API lỗi thì ném lỗi', async () => {
    api.failReads = true;
    await expect(fetchTodayCounts(hoursAgo(1))).rejects.toThrow();
  });
});

describe('fetchHistory', () => {
  it('trả các dòng mới trước và tổng', async () => {
    api.checkins.push({ id: 1, itemId: LEAF, at: hoursAgo(2), note: 'a' }, { id: 2, itemId: LEAF, at: hoursAgo(1), note: 'b' });
    const history = await fetchHistory(LEAF);
    expect(history.total).toBe(2);
    expect(history.rows.map((row) => row.note)).toEqual(['b', 'a']);
  });

  it.each([
    ['rows không phải mảng', { rows: {}, total: 0 }],
    ['dòng sai dạng', { rows: [{ id: 'x' }], total: 1 }],
    ['total âm', { rows: [], total: -1 }],
    ['thiếu total', { rows: [] }],
  ])('phản hồi %s thì ném lỗi', async (_, body) => {
    vi.stubGlobal('fetch', async () => new Response(JSON.stringify(body)));
    await expect(fetchHistory(LEAF)).rejects.toThrow();
  });
});

describe('postCheckIn', () => {
  it('trả dòng vừa tạo', async () => {
    const created = await postCheckIn(LEAF, 'Xong');
    expect(created).toMatchObject({ id: 1, note: 'Xong' });
    expect(api.checkinPosts).toEqual([{ itemId: LEAF, note: 'Xong' }]);
  });

  it('API từ chối kèm lý do thì ném Rejected', async () => {
    api.createError = 'Mục không còn tồn tại.';
    await expect(postCheckIn(LEAF, '')).rejects.toBeInstanceOf(Rejected);
    await expect(postCheckIn(LEAF, '')).rejects.toThrow('Mục không còn tồn tại.');
  });

  it('lỗi khác thì ném lỗi thường, phản hồi sai thì cũng ném', async () => {
    api.failWrites = true;
    await expect(postCheckIn(LEAF, '')).rejects.not.toBeInstanceOf(Rejected);
    vi.stubGlobal('fetch', async () => new Response(JSON.stringify({ checkin: { id: 'x' } }), { status: 201 }));
    await expect(postCheckIn(LEAF, '')).rejects.toThrow();
  });
});

describe('deleteCheckIn', () => {
  it('gửi DELETE đúng mã', async () => {
    api.checkins.push({ id: 5, itemId: LEAF, at: hoursAgo(1), note: '' });
    await deleteCheckIn(5);
    expect(api.checkinDeletes).toEqual([5]);
    expect(api.checkins).toEqual([]);
  });

  it('lỗi thì ném', async () => {
    api.failWrites = true;
    await expect(deleteCheckIn(5)).rejects.toThrow();
  });
});

describe('chức năng bị tắt (403)', () => {
  it('check-in ném Rejected kèm lời server', async () => {
    vi.stubGlobal('fetch', async () => new Response(JSON.stringify({ error: 'Bạn không được dùng chức năng này.' }), { status: 403 }));
    await expect(postCheckIn(LEAF, '')).rejects.toEqual(new Rejected('Bạn không được dùng chức năng này.'));
  });
});
