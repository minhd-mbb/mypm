import { beforeEach, describe, expect, it } from 'vitest';
import { resetStore, type FakeApi } from '../../../test/api';
import type { NewBatch } from '../domain/changes';
import { createSeed } from '../domain/seed';
import { isItems } from '../domain/validate';
import { useData } from './data';

const PROJECT = 's1-p1';
const state = () => useData.getState();
const day = { start: '2026-10-02', end: '2026-10-04' };
const batch: NewBatch = {
  parentId: PROJECT,
  items: [
    { id: 'n-a', parent: null, name: 'Epic A', ...day },
    { id: 'n-b', parent: 0, name: 'Việc 1', ...day },
  ],
};
let api: FakeApi;
beforeEach(() => {
  api = resetStore();
});

describe('tạo nhiều mục', () => {
  it('chỉ thêm khi API đã nhận, đúng cấp', async () => {
    await expect(state().createMany(batch)).resolves.toEqual({ ok: true });
    expect(api.batches).toEqual([batch]);
    expect(state().items['n-a']).toMatchObject({ type: 'epic', parentId: PROJECT });
    expect(state().items['n-b']).toMatchObject({ type: 'task', parentId: 'n-a' });
    expect(isItems(state().items)).toBe(true);
    expect(state().items[PROJECT].lastChildNo).toBe(state().items['n-a'].no);
  });

  it('API từ chối thì trả lý do, không thêm gì', async () => {
    api.createError = 'Mã mục đã tồn tại.';
    await expect(state().createMany(batch)).resolves.toEqual({ ok: false, error: 'Mã mục đã tồn tại.' });
    expect(state().items).toEqual(createSeed());
  });

  it('mất kết nối thì báo chung', async () => {
    api.down = true;
    await expect(state().createMany(batch)).resolves.toMatchObject({ ok: false });
    expect(state().items).toEqual(createSeed());
  });

  it('gửi hết thay đổi đang chờ trước khi tạo', async () => {
    void state().update(`${PROJECT}-e1-t3-u1`, { status: 'pending' });
    await state().createMany(batch);
    expect(api.sent).toHaveLength(1);
  });
});

describe('tạo Space', () => {
  it('thêm vào cuối danh sách gốc', async () => {
    const result = await state().create({
      id: 'n-s',
      parentId: null,
      name: 'Không gian',
      description: '',
      start: '2026-10-01',
      end: '2026-10-01',
      status: 'todo',
      urgent: false,
      code: 'MOI',
    });
    expect(result).toEqual({ ok: true });
    expect(state().items['n-s']).toMatchObject({ type: 'space', parentId: null, code: 'MOI' });
    expect(isItems(state().items)).toBe(true);
  });
});

describe('mất phản hồi sau khi database đã nhận', () => {
  it('tải lại thấy mục đã có thì coi như thành công', async () => {
    api.loseResponse = true;
    await expect(state().createMany(batch)).resolves.toEqual({ ok: true });
    expect(state().items['n-b']).toMatchObject({ parentId: 'n-a' });
  });

  it('chưa tải lại được thì báo lỗi; gửi lại cùng mã không tạo trùng', async () => {
    api.loseResponse = true;
    api.failReads = true;
    await expect(state().createMany(batch)).resolves.toMatchObject({ ok: false });
    const total = Object.keys(api.items).length;
    api.loseResponse = false;
    api.failReads = false;
    await expect(state().createMany(batch)).resolves.toEqual({ ok: true });
    expect(Object.keys(api.items)).toHaveLength(total);
    expect(state().items['n-a']).toBeDefined();
  });
});
