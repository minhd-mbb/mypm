import { afterEach, describe, expect, it, vi } from 'vitest';
import { createSeed } from '../domain/seed';
import { fetchItems, fetchTarget, Rejected, sendChanges, Unreachable } from './api';

const seed = createSeed();
const reply = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });
const stub = (response: Response) => {
  const fetchMock = vi.fn().mockResolvedValue(response);
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
};
afterEach(() => vi.unstubAllGlobals());

describe('fetchItems', () => {
  it('đổi danh sách thành dữ liệu theo mã, giữ thứ tự', async () => {
    const fetchMock = stub(reply({ items: Object.values(seed) }));
    const items = await fetchItems();
    expect(items).toEqual(seed);
    expect(Object.keys(items)).toEqual(Object.keys(seed));
    expect(fetchMock.mock.calls[0][0]).toBe('/api/items');
    expect(fetchMock.mock.calls[0][1].signal).toBeInstanceOf(AbortSignal);
  });

  it.each([
    ['mã lỗi', reply({ error: 'x' }, 500)],
    ['thiếu items', reply({})],
    ['mục sai dạng', reply({ items: [{ ...seed.s1, status: 'xong' }] })],
    ['không phải JSON', new Response('<html>')],
  ])('%s thì ném lỗi', async (_, response) => {
    stub(response);
    await expect(fetchItems()).rejects.toThrow();
  });
});

describe('sendChanges', () => {
  const changes = [{ op: 'patch', id: 's1', fields: { name: 'x' } }] as const;

  it('gửi JSON và trả số đã cấp', async () => {
    const fetchMock = stub(reply({ moved: [{ id: 'a', no: 3 }] }));
    expect(await sendChanges([...changes])).toEqual({ moved: [{ id: 'a', no: 3 }] });
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe('/api/changes');
    expect(init).toMatchObject({ method: 'POST', headers: { 'content-type': 'application/json' }, keepalive: false });
    expect(JSON.parse(init.body)).toEqual({ changes });
  });

  it('keepalive chỉ dùng khi gói đủ nhỏ', async () => {
    const fetchMock = stub(reply({ moved: [] }));
    await sendChanges([...changes], { keepalive: true });
    expect(fetchMock.mock.calls[0][1].keepalive).toBe(true);
    fetchMock.mockResolvedValue(reply({ moved: [] }));
    await sendChanges([{ op: 'patch', id: 's1', fields: { description: 'ă'.repeat(40000) } }], { keepalive: true });
    expect(fetchMock.mock.calls[1][1].keepalive).toBe(false);
  });

  it.each([reply({ error: 'x' }, 409), reply({ moved: 'x' })])('phản hồi không dùng được thì ném lỗi', async (response) => {
    stub(response);
    await expect(sendChanges([...changes])).rejects.toThrow();
  });
});

describe('fetchTarget', () => {
  it('đọc đích database kể cả khi health báo lỗi', async () => {
    stub(reply({ ok: false, target: 'local' }, 503));
    expect(await fetchTarget()).toBe('local');
  });

  it('không đọc được thì null', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('mạng')));
    expect(await fetchTarget()).toBeNull();
  });
});

describe('sendChanges: phân loại lỗi', () => {
  const changes = [{ op: 'patch', id: 's1', fields: { name: 'x' } }] as const;

  it('mất mạng hoặc máy chủ lỗi là Unreachable', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')));
    await expect(sendChanges([...changes])).rejects.toBeInstanceOf(Unreachable);
    stub(reply({}, 503));
    await expect(sendChanges([...changes])).rejects.toBeInstanceOf(Unreachable);
  });

  it('chức năng bị tắt (403) là lời từ chối, kèm lý do để hiển thị', async () => {
    stub(reply({ error: 'Bạn không được dùng chức năng này.' }, 403));
    const failed = sendChanges([...changes]);
    await expect(failed).rejects.toBeInstanceOf(Rejected);
    await expect(failed).rejects.toThrow('Bạn không được dùng chức năng này.');
  });

  it('API từ chối thì không phải Unreachable', async () => {
    stub(reply({ error: 'Không được.' }, 409));
    await expect(sendChanges([...changes])).rejects.toBeInstanceOf(Rejected);
    stub(reply({ error: 'sai' }, 400));
    await expect(sendChanges([...changes])).rejects.not.toBeInstanceOf(Unreachable);
  });
});
