// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { createSeed } from '../../src/modules/projects/domain/seed';
import { itemToRow } from './rows';

const items = createSeed();

describe('itemToRow', () => {
  it('giữ đủ trường của một mục', () => {
    const item = { ...items['s1-p1-e1-t3-u2'], description: 'Ghi chú', assignee: 'An' };
    expect(itemToRow(item, 7)).toEqual({
      uid: item.uid,
      id: item.id,
      type: 'subtask',
      parentId: 's1-p1-e1-t3',
      sortOrder: 7,
      name: item.name,
      description: 'Ghi chú',
      assignee: 'An',
      startDate: item.start,
      endDate: item.end,
      status: 'todo',
      urgent: true,
      progress: 0,
      code: null,
      no: item.no,
      lastChildNo: null,
    });
  });

  it('trường tùy chọn không có thì thành null, urgent thành false', () => {
    expect(itemToRow(items.s1, 0)).toMatchObject({ parentId: null, assignee: '', urgent: false, code: 'CONGVIEC', no: null });
  });

  it('giữ % đã làm', () => {
    expect(itemToRow({ ...items.s1, progress: 40 }, 0)).toMatchObject({ progress: 40 });
  });

  it('mục chưa được cấp ID thì lỗi', () => {
    expect(() => itemToRow({ ...items.s1, uid: undefined }, 0)).toThrow('s1');
  });
});
