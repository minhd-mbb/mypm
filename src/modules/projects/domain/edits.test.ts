import { describe, expect, it } from 'vitest';
import { addEdit, applyEdits, canEdit, cellValue, parseBlock, parseCell, planPaste, type Edit } from './edits';
import { buildTree } from './tree';
import type { Item, Items } from './types';

const item = (id: string, parentId: string | null, extra: Partial<Item> = {}): Item => ({
  id,
  type: parentId ? 'task' : 'epic',
  parentId,
  name: id,
  description: '',
  status: 'todo',
  ...extra,
});
const items: Items = Object.fromEntries(
  [
    item('e', null),
    item('a', 'e', { start: '2026-10-05', end: '2026-10-07' }),
    item('b', 'e', { status: 'done', progress: 100 }),
  ].map((i) => [i.id, i]),
);
const node = (id: string, from: Items = items) => buildTree(from).byId[id];
const apply = (...edits: Edit[]) => applyEdits(items, edits);

describe('sửa một ô', () => {
  it('tên được cắt khoảng trắng; tên rỗng bị bỏ qua', () => {
    expect(apply({ id: 'a', field: 'name', value: '  Mới ' }).a.name).toBe('Mới');
    expect(apply({ id: 'a', field: 'name', value: '   ' })).toBe(items);
  });

  it('ngày, số ngày, %, trạng thái theo đúng quy tắc sẵn có', () => {
    expect(apply({ id: 'a', field: 'days', value: 5 }).a.end).toBe('2026-10-09');
    expect(apply({ id: 'a', field: 'start', value: '2026-10-10' }).a.end).toBe('2026-10-10');
    expect(apply({ id: 'a', field: 'end', value: '2026-10-01' })).toBe(items);
    expect(apply({ id: 'a', field: 'percent', value: 100 }).a.status).toBe('done');
    expect(apply({ id: 'e', field: 'status', value: 'done' })).toBe(items);
    expect(apply({ id: 'e', field: 'status', value: 'cancelled' }).b.status).toBe('cancelled');
    expect(apply({ id: 'gone', field: 'name', value: 'x' })).toBe(items);
  });

  it('ô bị khóa theo quyền và quy tắc', () => {
    expect(canEdit(node('a'), 'name', false)).toBe(false);
    expect(canEdit(node('e'), 'percent', true)).toBe(false);
    expect(canEdit(node('b'), 'urgent', true)).toBe(false);
    expect(canEdit(node('b'), 'days', true)).toBe(false);
    expect(canEdit(node('a'), 'days', true)).toBe(true);
  });

  it('sửa liên tiếp cùng một ô chỉ giữ lần cuối', () => {
    const edits = addEdit(addEdit([], { id: 'a', field: 'name', value: 'x' }), { id: 'a', field: 'name', value: 'xy' });
    expect(edits).toEqual([{ id: 'a', field: 'name', value: 'xy' }]);
  });
});

describe('dán khối từ Excel', () => {
  it('đọc ô cách bằng tab, ô nhiều dòng trong ngoặc kép', () => {
    expect(parseBlock('a\t"b\nc ""d"""\r\ne\tf\r\n')).toEqual([
      ['a', 'b\nc "d"'],
      ['e', 'f'],
    ]);
  });

  it('đổi chữ dán thành giá trị; không hiểu thì null', () => {
    expect(parseCell('status', 'in progress')).toBe('in_progress');
    expect(parseCell('status', 'Hold')).toBe('pending');
    expect(parseCell('start', '5/10/2026')).toBe('2026-10-05');
    expect(parseCell('start', '2026-02-30')).toBeNull();
    expect(parseCell('urgent', 'x')).toBe(true);
    expect(parseCell('percent', '40%')).toBe(40);
    expect(parseCell('days', 'ba')).toBeNull();
  });

  it('điền sang phải, xuống dưới; ô không sửa được hoặc sai bị đếm', () => {
    const plan = planPaste(items, ['e', 'a', 'b'], { row: 1, field: 'name' }, [['A mới', 'An'], ['', 'Bình'], ['thừa', 'x']], () => true);
    const next = applyEdits(items, plan.edits);
    expect([next.a.name, next.a.assignee, next.b.assignee]).toEqual(['A mới', 'An', 'Bình']);
    // Tên rỗng và hai ô ngoài bảng.
    expect(plan.skipped).toBe(3);
    expect(cellValue(node('a', next), 'assignee')).toBe('An');
  });

  it('không đặt trạng thái mục có cấp dưới bằng cách dán', () => {
    const plan = planPaste(items, ['e'], { row: 0, field: 'status' }, [['Cancelled']], () => true);
    expect(plan).toEqual({ edits: [], skipped: 1 });
  });
});
