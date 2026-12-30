import { MODULE_IDS } from '../../../shared/domain/modules';
import { act } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { resetStore, type FakeApi } from '../../../test/api';
import { logoutGuard } from '../../../shared/auth/logout';
import { useSession } from '../../../shared/auth/session';
import { useFloatMessages } from '../../../shared/lib/floatMessage';
import type { RichDoc } from '../domain/content';
import { useFolders } from './folders';
import { notesStatus, resetNotes, saveStateOf, useNotes } from './notes';

const state = () => useNotes.getState();
const wait = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms));
const text = (value: string): RichDoc => ({ type: 'doc', content: [{ type: 'paragraph', content: [{ type: 'text', text: value }] }] });
const note = (title: string, folderId: string | null = null) => ({
  title,
  content: text(title),
  folderId,
  version: 1,
  updatedAt: '2026-12-15T00:00:00.000Z',
});
const titles = (key = 'root') => state().lists[key]?.map((n) => n.title);
let api: FakeApi;

beforeEach(async () => {
  vi.useFakeTimers();
  api = resetStore();
  api.noteFolders = [
    { id: 'a', parentId: null, name: 'A' },
    { id: 'b', parentId: 'a', name: 'B' },
  ];
  api.notes = { n1: note('Một'), n2: note('Hai'), n3: note('Trong B', 'b') };
  await state().loadList(null);
  await state().open('n1');
});
afterEach(() => {
  resetNotes();
  vi.useRealTimers();
});

describe('store note: tự lưu', () => {
  it('lưu sau đúng 15 giây không sửa', async () => {
    state().edit('n1', { content: text('mới') });
    expect(state().docs.n1.content).toEqual(text('mới'));
    await wait(14999);
    expect(api.noteSaves).toEqual([]);
    expect(notesStatus().state).toBe('pending');
    await wait(1);
    expect(api.noteSaves).toEqual(['n1']);
    expect(api.notes.n1).toMatchObject({ content: text('mới'), version: 2 });
    expect(notesStatus().state).toBe('saved');
  });

  it('gõ liên tục thì muộn nhất 60 giây vẫn lưu', async () => {
    for (let second = 0; second < 60; second += 10) {
      state().edit('n1', { content: text(`giây ${second}`) });
      await wait(second === 50 ? 9999 : 10000);
    }
    expect(api.noteSaves).toEqual([]);
    await wait(1);
    expect(api.noteSaves).toEqual(['n1']);
  });

  it('save() gửi ngay; tiêu đề đổi cả ở danh sách', async () => {
    state().edit('n1', { title: 'Đổi' });
    expect(titles()).toContain('Đổi');
    expect(await state().save('n1')).toBe(true);
    expect(api.notes.n1.title).toBe('Đổi');
    expect(await state().save('n1')).toBe(true);
    expect(api.noteSaves).toEqual(['n1']);
  });

  it('đổi sang note khác trước khi lưu: chữ vẫn vào đúng note', async () => {
    state().edit('n1', { content: text('của một') });
    await state().open('n2');
    state().edit('n2', { content: text('của hai') });
    await wait(15000);
    expect(api.notes.n1.content).toEqual(text('của một'));
    expect(api.notes.n2.content).toEqual(text('của hai'));
  });

  it('mở lại note chưa lưu thì không bị bản trên server đè', async () => {
    state().edit('n1', { content: text('đang gõ') });
    expect(await state().open('n1')).toBe('ready');
    expect(state().docs.n1.content).toEqual(text('đang gõ'));
  });

  it('bản server không đổi thì không bắt trình soạn dựng lại; đổi nơi khác thì có', async () => {
    const before = state().loaded.n1;
    await state().open('n1');
    expect(state().loaded.n1).toBe(before);
    api.notes.n1 = { ...api.notes.n1, content: text('nơi khác'), version: 5 };
    await state().open('n1');
    expect(state().loaded.n1).toBe(before + 1);
    expect(state().docs.n1.content).toEqual(text('nơi khác'));
  });

  it('server đã đổi: conflict, không ghi đè; tải lại lấy bản server', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    api.notes.n1 = { ...api.notes.n1, content: text('nơi khác'), version: 7 };
    const before = state().loaded.n1;
    state().edit('n1', { content: text('ở đây') });
    await wait(15000);
    expect(saveStateOf('n1')).toBe('conflict');
    expect(api.notes.n1.content).toEqual(text('nơi khác'));
    await state().reload('n1');
    expect(state().docs.n1).toMatchObject({ content: text('nơi khác'), version: 7 });
    expect(state().loaded.n1).toBe(before + 1);
    expect(saveStateOf('n1')).toBe('saved');
  });

  it('note quá lớn: báo rõ, giữ nội dung, không hiện đã lưu', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    state().edit('n1', { content: text('a'.repeat(201_000)) });
    expect(await state().save('n1')).toBe(false);
    expect(useFloatMessages.getState().items.map((m) => m.content)).toContain(
      'Note quá lớn nên không lưu được. Rút bớt nội dung rồi thử lại.',
    );
    expect(state().docs.n1.content).toEqual(text('a'.repeat(201_000)));
    expect(notesStatus().state).toBe('error');
  });
});

describe('store note: nội dung API không nhận', () => {
  it('thuộc tính lạ bị bỏ khỏi bản gửi đi, note vẫn lưu được', async () => {
    const link = { type: 'link', attrs: { href: 'https://example.com', title: 2024 } };
    state().edit('n1', { content: { type: 'doc', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'x', marks: [link] }] }] } });
    expect(await state().save('n1')).toBe(true);
    expect(api.notes.n1.content).toEqual({
      type: 'doc',
      content: [{ type: 'paragraph', content: [{ type: 'text', text: 'x', marks: [{ type: 'link', attrs: { href: 'https://example.com' } }] }] }],
    });
  });

  it('lồng quá sâu: nói rõ lý do thay vì chỉ "chưa lưu được"', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    let node: RichDoc['content'] = [{ type: 'paragraph' }];
    for (let level = 0; level < 30; level++) node = [{ type: 'blockquote', content: node }];
    state().edit('n1', { content: { type: 'doc', content: node } });
    expect(await state().save('n1')).toBe(false);
    expect(useFloatMessages.getState().items.map((m) => m.content)).toContain(
      'Nội dung có phần không lưu được, ví dụ danh sách hay trích dẫn lồng quá sâu. Bớt cấp lồng rồi thử lại.',
    );
    expect(api.noteSaves).toEqual([]);
  });
});

describe('store note: danh sách và thao tác', () => {
  it('tạo note mới ở folder rồi đứng đầu danh sách', async () => {
    await state().loadList('a');
    const id = await state().create('a');
    expect(api.notes[id!]).toMatchObject({ folderId: 'a', title: '' });
    expect(state().lists.a[0].id).toBe(id);
    expect(state().docs[id!]).toMatchObject({ folderId: 'a', version: 1 });
  });

  it('đổi tên note chưa mở', async () => {
    await state().rename('n2', 'Hai mới');
    expect(api.notes.n2.title).toBe('Hai mới');
    expect(titles()).toContain('Hai mới');
  });

  it('chuyển note: rời danh sách cũ, vào danh sách mới, đang sửa vẫn lưu được', async () => {
    await state().loadList('a');
    state().edit('n1', { content: text('sửa') });
    expect(await state().move('n1', 'a')).toBe(true);
    expect(titles()).toEqual(['Hai']);
    expect(titles('a')).toContain('Một');
    await wait(15000);
    expect(api.notes.n1).toMatchObject({ folderId: 'a', content: text('sửa') });
    expect(notesStatus().state).toBe('saved');
  });

  it('xóa note đang có thay đổi chưa lưu thì không gửi nữa', async () => {
    state().edit('n1', { content: text('bỏ') });
    expect(await state().remove('n1')).toBe(true);
    await wait(60000);
    expect(api.noteSaves).toEqual([]);
    expect(titles()).toEqual(['Hai']);
    expect(notesStatus().state).toBe('saved');
  });

  it('xóa folder chứa note chưa lưu: không gửi PUT, không kẹt trạng thái', async () => {
    await useFolders.getState().load();
    await state().open('n3');
    state().edit('n3', { content: text('sắp mất') });
    expect(await useFolders.getState().remove('a')).toBe(true);
    await wait(60000);
    expect(api.noteSaves).toEqual([]);
    expect(state().docs.n3).toBeUndefined();
    expect(state().lists.b).toBeUndefined();
    expect(notesStatus()).toEqual({ state: 'saved', dueAt: null });
  });

  it('đăng xuất gửi hết; người khác đăng nhập thì bỏ note người trước', async () => {
    useSession.setState({ status: 'in', user: { id: 'u1', username: 'a', role: 'user', modules: [...MODULE_IDS] } });
    state().edit('n1', { content: text('trước khi thoát') });
    expect(await logoutGuard.flush()).toBe(true);
    expect(api.notes.n1.content).toEqual(text('trước khi thoát'));
    useSession.setState({ status: 'out', user: null });
    useSession.setState({ status: 'in', user: { id: 'u2', username: 'b', role: 'user', modules: [...MODULE_IDS] } });
    expect(state().docs).toEqual({});
    expect(state().lists).toEqual({});
  });
});

const OFF = 'Bạn không được dùng chức năng này.';
/** Từ giờ mọi request ghi tới `prefix` bị 403, như khi chức năng vừa bị tắt. Trả hàm mở lại. */
const switchOff = (prefix: string) => {
  const real = globalThis.fetch;
  vi.stubGlobal('fetch', async (url: string, init?: RequestInit) =>
    url.startsWith(prefix) && (init?.method ?? 'GET') !== 'GET'
      ? new Response(JSON.stringify({ error: OFF }), { status: 403, headers: { 'content-type': 'application/json' } })
      : real(url, init),
  );
  return () => vi.stubGlobal('fetch', real);
};
const messages = () => useFloatMessages.getState().items.map((item) => item.content);

describe('store note: chức năng bị tắt (403)', () => {
  beforeEach(() => useFloatMessages.setState({ items: [] }));

  it('lưu bị từ chối thì báo đúng lời server; đăng xuất không bị kẹt nhưng vẫn hỏi bỏ nội dung', async () => {
    await state().open('n1');
    state().edit('n1', { content: text('chưa gửi được') });
    const restore = switchOff('/api/notes');
    expect(await state().save('n1')).toBe(false);
    expect(messages()).toEqual([OFF]);
    expect(saveStateOf('n1')).toBe('error');
    expect(await logoutGuard.flush()).toBe(true);
    expect(logoutGuard.hasUnsaved()).toBe(true);
    // Lần sau hỏng vì lý do khác thì vẫn chặn đăng xuất như cũ.
    restore();
    api.failWrites = true;
    expect(await logoutGuard.flush()).toBe(false);
  });

  it('tạo, đổi tên, xóa bị từ chối cũng báo đúng lời server, không đổ cho kết nối', async () => {
    await state().open('n1');
    switchOff('/api/notes');
    expect(await state().create(null)).toBeNull();
    expect(messages()).toEqual([OFF]);
    useFloatMessages.setState({ items: [] });
    await state().rename('n1', 'Tên khác');
    expect(messages()).toEqual([OFF]);
    useFloatMessages.setState({ items: [] });
    expect(await state().remove('n2')).toBe(false);
    expect(messages()).toEqual([OFF]);
  });
});
