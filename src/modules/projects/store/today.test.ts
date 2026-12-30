import { beforeEach, describe, expect, it, vi } from 'vitest';
import { resetStore } from '../../../test/api';
import { useFloatMessages } from '../../../shared/lib/floatMessage';
import { useToday } from './today';

const OFF = 'Bạn không được dùng chức năng này.';
const messages = () => useFloatMessages.getState().items.map((item) => item.content);

beforeEach(() => {
  resetStore();
  useFloatMessages.setState({ items: [] });
  vi.stubGlobal('fetch', async () => new Response(JSON.stringify({ error: OFF }), { status: 403 }));
});

describe('dấu Today khi chức năng bị tắt (403)', () => {
  it('bật dấu: báo đúng lời server, trả dấu về như cũ', async () => {
    await useToday.getState().toggle('s1-p1-e1-t1-u1', true);
    expect(messages()).toEqual([OFF]);
    expect(useToday.getState().ids).toEqual([]);
  });

  it('xếp thứ tự: báo đúng lời server', async () => {
    await useToday.getState().reorder(['s1-p1-e1-t1-u1']);
    expect(messages()).toEqual([OFF]);
  });
});
