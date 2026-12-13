import { beforeEach, describe, expect, it, vi } from 'vitest';
import { resetStore } from '../../../test/api';
import { floatMessage } from '../../../shared/lib/floatMessage';
import { buildTree } from '../domain/tree';
import { queue, useData } from './data';
import { useSheetDraft } from './sheetDraft';

const A = 's1-p1-e1-t1-u1';
const B = 's1-p1-e1-t1-u2';
let api: ReturnType<typeof resetStore>;
const items = () => useData.getState().items;
const node = (id: string) => buildTree(items()).byId[id];

beforeEach(() => {
  api = resetStore();
  vi.spyOn(floatMessage, 'show').mockClear();
  useData.getState().update(A, { status: 'todo' });
  useData.getState().update(B, { status: 'todo' });
  useData.getState().setDates(A, '2026-03-01', '2026-03-05');
  useData.getState().setDates(B, '2026-03-10', '2026-03-12');
});

const link = () => useData.getState().link(A, B);

describe('store: dependency', () => {
  it('nối thì mục sau dời ngay, và gửi cả kết nối lẫn ngày mới', async () => {
    await queue.flush();
    expect(link()).toBeNull();
    expect(node(B)).toMatchObject({ predecessorId: A, start: '2026-03-05', end: '2026-03-07' });
    await queue.flush();
    expect(api.sent.flat()).toContainEqual({
      op: 'patch',
      id: B,
      fields: { start: '2026-03-05', end: '2026-03-07', predecessorId: A },
    });
  });

  it('không nối được thì trả lý do, không đổi gì', () => {
    link();
    const before = items();
    expect(useData.getState().link(A, 's1-p1-e1-t1-u3')).toMatch(/đã có mục sau/);
    expect(items()).toBe(before);
  });

  it('đổi ngày kết thúc mục trước thì mục sau dời theo, hoàn tác trả lại cả hai', () => {
    link();
    useData.getState().setDates(A, '2026-03-01', '2026-03-09');
    expect(node(B).start).toBe('2026-03-09');
    useData.getState().undoLast();
    expect(node(A).end).toBe('2026-03-05');
    expect(node(B).start).toBe('2026-03-05');
  });

  it('đổi ngày bắt đầu hoặc trạng thái mục sau thì báo lỗi và giữ nguyên', () => {
    link();
    const before = items();
    useData.getState().setStart(B, '2026-03-02');
    useData.getState().update(B, { status: 'in_progress' });
    useData.getState().shift(B, 3);
    useData.getState().setProgress(B, 50);
    expect(items()).toBe(before);
    expect(floatMessage.show).toHaveBeenCalledWith(expect.objectContaining({ timeout: 5 }));
  });

  it('bỏ nối giữ nguyên ngày; xóa mục trước thì mục sau được tự do', () => {
    link();
    useData.getState().unlink(B);
    expect(node(B)).not.toHaveProperty('predecessorId');
    expect(node(B).start).toBe('2026-03-05');
    link();
    useData.getState().remove(A);
    useData.getState().update(B, { status: 'in_progress' });
    expect(node(B).status).toBe('in_progress');
  });

  it('không tạo mục bắt đầu trước mục trước của cấp trên; không tạo mục đang làm dưới mục bị giữ', async () => {
    useData.getState().setSubtreeStatus('s1-p1-e1-t1', 'todo');
    useData.getState().setSubtreeStatus('s1-p1-e1-t2', 'todo');
    expect(useData.getState().link('s1-p1-e1-t1', 's1-p1-e1-t2')).toBeNull();
    const make = (status: 'todo' | 'in_progress', start?: string) =>
      useData.getState().create({ id: 'moi-1', parentId: 's1-p1-e1-t2', name: 'Mới', description: '', status, urgent: false, ...(start && { start, end: start }) });
    expect(node('s1-p1-e1-t2').predecessorId).toBe('s1-p1-e1-t1');
    expect(await make('in_progress')).toMatchObject({ ok: false });
    expect(await make('todo', '2000-01-01')).toMatchObject({ ok: false, error: expect.stringMatching(/Ngày bắt đầu/) });
  });
});

describe('store: sau review', () => {
  it('đổi ngày làm kết nối hai cấp mâu thuẫn thì bị chặn', () => {
    const [x, y] = ['s1-p1-e1-t1', 's1-p1-e1-t2'];
    const state = () => useData.getState();
    state().setSubtreeStatus(x, 'todo');
    state().setSubtreeStatus(y, 'todo');
    expect(state().link(x, y)).toBeNull();
    const child = Object.values(items()).find((entry) => entry.parentId === y)!.id;
    expect(state().link(A, child)).toMatch(/mâu thuẫn/i);
  });

  it('Excel: Save bị chặn thì giữ nguyên bản nháp', () => {
    link();
    useSheetDraft.getState().push([{ id: B, field: 'status', value: 'in_progress' }]);
    useSheetDraft.getState().save();
    expect(useSheetDraft.getState().edits).toHaveLength(1);
    useSheetDraft.getState().clear();
  });

  it('API từ chối thì hiện lý do của API', async () => {
    await queue.flush();
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(new Response(JSON.stringify({ error: 'Lý do từ API' }), { status: 409 }));
    useData.getState().update(A, { name: 'Đổi tên' });
    await queue.flush();
    expect(floatMessage.show).toHaveBeenCalledWith(expect.objectContaining({ content: 'Lý do từ API' }));
  });
});
