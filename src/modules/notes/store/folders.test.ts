import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useFloatMessages } from '../../../shared/lib/floatMessage';
import { resetStore, type FakeApi } from '../../../test/api';
import { useFolders } from './folders';

let api: FakeApi;
const folders = () => useFolders.getState().folders.map((f) => [f.id, f.parentId, f.name, f.noteCount]);
const messages = () => useFloatMessages.getState().items.map((m) => m.content);
const store = () => useFolders.getState();

beforeEach(() => {
  api = resetStore();
  api.noteFolders = [
    { id: 'a', parentId: null, name: 'Công việc' },
    { id: 'b', parentId: 'a', name: 'Năm' },
  ];
  api.notes = { n1: { title: 'x', content: { type: 'doc', content: [{ type: 'paragraph' }] }, folderId: 'b', version: 1, updatedAt: '2026-12-15T00:00:00.000Z' } };
});

describe('store folder của Notes', () => {
  it('tải danh sách kèm số note', async () => {
    expect(store().state).toBe('loading');
    await store().load();
    expect(store().state).toBe('ready');
    expect(folders()).toEqual([
      ['a', null, 'Công việc', 0],
      ['b', 'a', 'Năm', 1],
    ]);
  });

  it('tạo, đổi tên, chuyển, xóa', async () => {
    await store().load();
    const id = await store().create('b');
    expect(folders()).toContainEqual([id, 'b', 'Folder mới', 0]);
    await store().rename(id!, 'Tháng');
    expect(folders()).toContainEqual([id, 'b', 'Tháng', 0]);
    expect(await store().move(id!, null)).toBe(true);
    expect(folders()).toContainEqual([id, null, 'Tháng', 0]);
    expect(await store().remove('a')).toBe(true);
    expect(folders()).toEqual([[id, null, 'Tháng', 0]]);
  });

  it('tên trống hoặc không đổi thì không gửi', async () => {
    await store().load();
    api.failWrites = true;
    await store().rename('a', '   ');
    await store().rename('a', 'Công việc');
    expect(messages()).toEqual([]);
  });

  it('API lỗi thì giữ nguyên và báo', async () => {
    await store().load();
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    api.failWrites = true;
    expect(await store().create(null)).toBeNull();
    await store().rename('a', 'Khác');
    expect(await store().remove('a')).toBe(false);
    expect(folders().map((f) => f[2])).toEqual(['Công việc', 'Năm']);
    expect(messages().length).toBeGreaterThan(0);
  });

  it('API từ chối theo quy tắc thì hiện đúng lời từ chối', async () => {
    await store().load();
    api.createError = 'Folder chỉ được tối đa 3 cấp.';
    expect(await store().move('b', null)).toBe(false);
    expect(messages()).toContain('Folder chỉ được tối đa 3 cấp.');
  });

  it('phản hồi có vòng lặp thì báo lỗi, không nhận', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    api.noteFolders = [
      { id: 'a', parentId: 'b', name: 'A' },
      { id: 'b', parentId: 'a', name: 'B' },
    ];
    await store().load();
    expect(store().state).toBe('error');
    expect(folders()).toEqual([]);
  });
});
