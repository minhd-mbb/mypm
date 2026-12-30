import { beforeEach, describe, expect, it, vi } from 'vitest';
import { resetStore, type FakeApi } from '../../../test/api';
import { task } from '../../../test/recurring';
import { Rejected } from './api';
import {
  createRecurring,
  deleteRecurring,
  fetchRecurring,
  markOccurrence,
  unmarkOccurrence,
  updateRecurring,
} from './recurringApi';

let api: FakeApi;
const stub = (body: unknown, status = 200) => vi.stubGlobal('fetch', async () => new Response(JSON.stringify(body), { status }));

beforeEach(() => {
  api = resetStore();
});

describe('fetchRecurring', () => {
  it('trả việc và dấu trong khoảng', async () => {
    api.recurring['n-viec1'] = task();
    api.recurringMarks.push('n-viec1@2026-12-09', 'n-viec1@2027-01-20');
    const result = await fetchRecurring('2026-12-01', '2026-12-31');
    expect(result.tasks).toEqual([task()]);
    expect(result.marks).toEqual({ 'n-viec1': ['2026-12-09'] });
  });

  it.each([
    ['tasks không phải mảng', { tasks: {}, marks: {} }],
    ['việc thiếu trường', { tasks: [{ id: 'n-1' }], marks: {} }],
    ['việc có luật sai', { tasks: [task({ rule: { unit: 'hour' } as never })], marks: {} }],
    ['marks không phải đối tượng', { tasks: [], marks: [] }],
    ['dấu sai ngày', { tasks: [], marks: { 'n-viec1': ['hom-nay'] } }],
    ['mã dấu sai dạng', { tasks: [], marks: { 'Mã Lạ': ['2026-12-01'] } }],
  ])('phản hồi %s thì ném lỗi', async (_, body) => {
    stub(body);
    await expect(fetchRecurring('2026-12-01', '2026-12-31')).rejects.toThrow();
  });

  it('API lỗi thì ném lỗi', async () => {
    api.failReads = true;
    await expect(fetchRecurring('2026-12-01', '2026-12-31')).rejects.toThrow();
  });
});

describe('createRecurring, updateRecurring', () => {
  it('tạo trả việc đã lưu; gửi lại cùng mã không tạo trùng', async () => {
    expect(await createRecurring(task())).toEqual(task());
    await createRecurring(task({ name: 'Tên khác' }));
    expect(Object.keys(api.recurring)).toEqual(['n-viec1']);
  });

  it('sửa gửi các trường đổi và trả việc đã lưu', async () => {
    api.recurring['n-viec1'] = task();
    expect(await updateRecurring('n-viec1', { name: 'Mới' })).toEqual(task({ name: 'Mới' }));
  });

  it('API từ chối kèm lý do thì ném Rejected; lỗi khác thì ném lỗi thường', async () => {
    api.createError = 'Mã việc đã được dùng.';
    await expect(createRecurring(task())).rejects.toBeInstanceOf(Rejected);
    await expect(createRecurring(task())).rejects.toThrow('Mã việc đã được dùng.');
    api.createError = null;
    api.failWrites = true;
    await expect(createRecurring(task())).rejects.not.toBeInstanceOf(Rejected);
  });

  it('phản hồi sai thì ném', async () => {
    stub({ task: { id: 5 } }, 201);
    await expect(createRecurring(task())).rejects.toThrow();
  });
});

describe('deleteRecurring, markOccurrence, unmarkOccurrence', () => {
  it('xóa việc kéo theo dấu', async () => {
    api.recurring['n-viec1'] = task();
    api.recurringMarks.push('n-viec1@2026-12-09');
    await deleteRecurring('n-viec1');
    expect(api.recurring).toEqual({});
    expect(api.recurringMarks).toEqual([]);
  });

  it('đánh dấu và bỏ đánh dấu', async () => {
    api.recurring['n-viec1'] = task();
    await markOccurrence('n-viec1', '2026-12-09');
    expect(api.recurringMarks).toEqual(['n-viec1@2026-12-09']);
    await unmarkOccurrence('n-viec1', '2026-12-09');
    expect(api.recurringMarks).toEqual([]);
  });

  it('đánh dấu bị từ chối kèm lý do thì ném Rejected; lỗi khác ném lỗi thường', async () => {
    api.createError = 'Chưa đến ngày này.';
    await expect(markOccurrence('n-viec1', '2099-01-01')).rejects.toBeInstanceOf(Rejected);
    api.createError = null;
    api.failWrites = true;
    await expect(deleteRecurring('n-viec1')).rejects.toThrow();
    await expect(unmarkOccurrence('n-viec1', '2026-12-09')).rejects.toThrow();
  });
});

describe('chức năng bị tắt (403)', () => {
  it('ghi việc lặp lại ném Rejected kèm lời server', async () => {
    stub({ error: 'Bạn không được dùng chức năng này.' }, 403);
    await expect(createRecurring(task())).rejects.toEqual(new Rejected('Bạn không được dùng chức năng này.'));
    await expect(deleteRecurring('n-viec1')).rejects.toEqual(new Rejected('Bạn không được dùng chức năng này.'));
  });
});
