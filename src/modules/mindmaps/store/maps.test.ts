import { MODULE_IDS } from '../../../shared/domain/modules';
import { act } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { resetStore, type FakeApi } from '../../../test/api';
import { logoutGuard } from '../../../shared/auth/logout';
import { useSession } from '../../../shared/auth/session';
import { useFloatMessages } from '../../../shared/lib/floatMessage';
import { addChild, patchNode } from '../domain/doc';
import { mapsStatus, resetMaps, useMaps } from './maps';

const state = () => useMaps.getState();
const wait = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms));
let api: FakeApi;
const add = (id: string, node: string) => state().edit(id, (doc) => ({ ...doc, nodes: addChild(doc.nodes, null, node)! }));

beforeEach(async () => {
  vi.useFakeTimers();
  api = resetStore();
  api.maps = {
    m1: { id: 'm1', name: 'Một', nodes: [], version: 1 },
    m2: { id: 'm2', name: 'Hai', nodes: [], version: 1 },
  };
  await state().loadList();
  await state().open('m1');
});
afterEach(() => {
  resetMaps();
  vi.useRealTimers();
});

describe('store bản vẽ', () => {
  it('sửa thì đổi màn hình ngay, lưu cả bản sau 15 giây', async () => {
    add('m1', 'n1');
    expect(state().docs.m1.nodes).toHaveLength(1);
    expect(api.mapSaves).toEqual([]);
    expect(mapsStatus().state).toBe('pending');
    await wait(15000);
    expect(api.mapSaves).toEqual(['m1']);
    expect(api.maps.m1).toMatchObject({ version: 2, nodes: [{ id: 'n1' }] });
    expect(mapsStatus().state).toBe('saved');
  });

  it('lượt lưu sau dùng version mới', async () => {
    add('m1', 'n1');
    await wait(15000);
    add('m1', 'n2');
    await wait(15000);
    expect(api.maps.m1.version).toBe(3);
  });

  it('đổi tên bản vẽ đổi cả ở danh sách', () => {
    state().edit('m1', (doc) => ({ ...doc, name: 'Tên mới' }));
    expect(state().list.find((m) => m.id === 'm1')!.name).toBe('Tên mới');
  });

  it('lưu lỗi rồi đổi bản vẽ và quay lại: nội dung còn nguyên, có mạng thì gửi', async () => {
    api.failWrites = true;
    add('m1', 'n1');
    await wait(15000);
    expect(mapsStatus().state).toBe('error');
    await state().open('m2');
    await state().open('m1');
    expect(state().docs.m1.nodes).toHaveLength(1);
    api.failWrites = false;
    window.dispatchEvent(new Event('online'));
    await wait(0);
    expect(api.maps.m1.nodes).toHaveLength(1);
  });

  it('server đã đổi: conflict; tải lại lấy bản server', async () => {
    api.maps.m1 = { id: 'm1', name: 'Bản khác', nodes: [], version: 7 };
    add('m1', 'n1');
    await wait(15000);
    expect(mapsStatus().state).toBe('conflict');
    await state().reload('m1');
    expect(state().docs.m1).toMatchObject({ name: 'Bản khác', nodes: [], version: 7 });
    expect(mapsStatus().state).toBe('saved');
  });

  it('tải lại không được thì vẫn giữ xung đột, không coi là đã lưu', async () => {
    api.maps.m1 = { id: 'm1', name: 'Bản khác', nodes: [], version: 7 };
    add('m1', 'n1');
    await wait(15000);
    api.failReads = true;
    await state().reload('m1');
    expect(mapsStatus().state).toBe('conflict');
    expect(logoutGuard.hasUnsaved()).toBe(true);
    expect(state().docs.m1.nodes).toHaveLength(1);
    expect(useFloatMessages.getState().items.at(-1)).toMatchObject({
      content: 'Không tải lại được bản vẽ. Kiểm tra kết nối rồi thử lại.',
      highlight: 'error',
      timeout: 5,
    });
    api.failReads = false;
    await state().reload('m1');
    expect(state().docs.m1).toMatchObject({ name: 'Bản khác', version: 7 });
    expect(mapsStatus().state).toBe('saved');
  });

  it('xóa bản vẽ đang chờ lưu thì không gửi PUT', async () => {
    add('m1', 'n1');
    await expect(state().remove('m1')).resolves.toBe(true);
    await wait(60000);
    expect(api.mapSaves).toEqual([]);
    expect(state().list.map((m) => m.id)).toEqual(['m2']);
    expect(state().docs.m1).toBeUndefined();
  });

  it('xóa không được thì giữ bản vẽ và thay đổi chờ lưu', async () => {
    add('m1', 'n1');
    api.failWrites = true;
    await expect(state().remove('m1')).resolves.toBe(false);
    api.failWrites = false;
    await state().flushAll();
    expect(api.maps.m1.nodes).toHaveLength(1);
  });

  it('tạo bản vẽ mới', async () => {
    const id = await state().create('Ba');
    expect(state().list[0]).toMatchObject({ id, name: 'Ba' });
    expect(state().docs[id!]).toEqual({ name: 'Ba', nodes: [], version: 1 });
  });

  it('đăng xuất: gửi hết trước; không gửi được thì báo còn chưa lưu; bỏ thì xóa sạch', async () => {
    add('m1', 'n1');
    api.failWrites = true;
    const flushed = logoutGuard.flush();
    await wait(0);
    await expect(flushed).resolves.toBe(false);
    expect(logoutGuard.hasUnsaved()).toBe(true);
    logoutGuard.discard();
    expect(state().docs).toEqual({});
    expect(state().list).toEqual([]);
    expect(logoutGuard.hasUnsaved()).toBe(false);
  });

  it('người khác đăng nhập trên cùng trang thì không giữ gì của người trước', async () => {
    add('m1', 'n1');
    useSession.setState({ status: 'out', user: null });
    useSession.setState({ status: 'in', user: { id: 'u2', username: 'khac', role: 'user', modules: [...MODULE_IDS] } });
    await wait(60000);
    expect(state().docs).toEqual({});
    expect(api.mapSaves).toEqual([]);
  });

  it('bản vẽ quá lớn: nói rõ lý do', async () => {
    const note = 'ệ'.repeat(500);
    state().edit('m1', (doc) => ({
      ...doc,
      nodes: Array.from({ length: 500 }, (_, i) => ({ id: `n${i}`, parentId: null, name: 'x', note })),
    }));
    await wait(15000);
    expect(mapsStatus().state).toBe('error');
    expect(useFloatMessages.getState().items.at(-1)).toMatchObject({
      content: 'Bản vẽ quá lớn nên không lưu được. Rút ngắn ghi chú hoặc xóa bớt node.',
      highlight: 'error',
      timeout: 5,
    });
  });

  it('sửa màu qua patchNode được lưu', async () => {
    add('m1', 'n1');
    state().edit('m1', (doc) => ({ ...doc, nodes: patchNode(doc.nodes, 'n1', { color: 'green' }) }));
    await state().flushAll();
    expect(api.maps.m1.nodes[0].color).toBe('green');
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

describe('store bản vẽ: chức năng bị tắt (403)', () => {
  beforeEach(() => useFloatMessages.setState({ items: [] }));

  it('lưu bị từ chối thì báo đúng lời server; đăng xuất không bị kẹt nhưng vẫn hỏi bỏ nội dung', async () => {
    add('m1', 'a');
    switchOff('/api/mindmaps');
    expect(await state().flushAll()).toBe(false);
    expect(messages()).toEqual([OFF]);
    expect(mapsStatus().state).toBe('error');
    expect(await logoutGuard.flush()).toBe(true);
    expect(logoutGuard.hasUnsaved()).toBe(true);
  });

  it('tạo, xóa bị từ chối cũng báo đúng lời server', async () => {
    switchOff('/api/mindmaps');
    expect(await state().create('Ba')).toBeNull();
    expect(messages()).toEqual([OFF]);
    useFloatMessages.setState({ items: [] });
    expect(await state().remove('m2')).toBe(false);
    expect(messages()).toEqual([OFF]);
  });
});
