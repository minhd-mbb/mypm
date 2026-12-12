import { describe, expect, it } from 'vitest';
import { addDays } from '../../../shared/lib/dates';
import { fullKey } from './identity';
import { createSeed, SEED_END, SEED_START } from './seed';
import { buildTree, moveItem, setLeafDates, shiftSubtree } from './tree';

const items = createSeed();
const tree = buildTree(items);
const ofType = (type: string) => Object.values(items).filter((i) => i.type === type);

describe('seed', () => {
  it('đủ số lượng ở mỗi cấp', () => {
    const counts = ['space', 'project', 'epic', 'task', 'subtask'].map((t) => ofType(t).length);
    expect(counts).toEqual([2, 4, 12, 60, 240]);
  });

  it('ngày subtask nằm trong tháng 9 đến 11/2026', () => {
    for (const i of ofType('subtask')) {
      expect(i.start! >= SEED_START && i.end! <= SEED_END && i.start! <= i.end!).toBe(true);
    }
  });

  it('cho cùng kết quả mỗi lần chạy', () => {
    expect(createSeed()).toEqual(items);
  });
});

describe('cộng dồn', () => {
  it('cấp trên lấy start nhỏ nhất và end lớn nhất của con trực tiếp', () => {
    for (const node of Object.values(tree.byId).filter((n) => n.childIds.length)) {
      const children = node.childIds.map((c) => tree.byId[c]);
      expect(node.start).toBe(children.map((c) => c.start).sort()[0]);
      expect(node.end).toBe(children.map((c) => c.end).sort().at(-1));
    }
  });
});

describe('thao tác', () => {
  it('dời cấp cha thì cả nhánh dời theo, nhánh khác giữ nguyên', () => {
    const next = buildTree(shiftSubtree(items, 's1-p1', 5));
    expect(next.byId['s1-p1'].start).toBe(addDays(tree.byId['s1-p1'].start!, 5));
    expect(next.byId['s1-p1-e2-t3-u4'].end).toBe(addDays(items['s1-p1-e2-t3-u4'].end!, 5));
    expect(next.byId['s1-p2']).toEqual(tree.byId['s1-p2']);
  });

  it('sửa ngày subtask làm mọi cấp trên tính lại', () => {
    const next = buildTree(setLeafDates(items, 's1-p1-e1-t1-u1', '2027-01-01', '2027-01-05'));
    for (const id of ['s1-p1-e1-t1', 's1-p1-e1', 's1-p1', 's1']) {
      expect(next.byId[id].end).toBe('2027-01-05');
    }
  });

  it('không đặt ngày trực tiếp cho mục có con, không nhận end trước start', () => {
    expect(setLeafDates(items, 's1-p1', '2026-09-01', '2026-09-02')).toBe(items);
    expect(setLeafDates(items, 's1-p1-e1-t1-u1', '2026-09-05', '2026-09-01')).toBe(items);
  });

  it('chỉ chuyển sang cha đúng cấp', () => {
    expect(moveItem(items, 's1-p1-e1-t1', 's2-p1')).toBe(items);
    const next = buildTree(moveItem(items, 's1-p1-e1-t1', 's2-p1-e1'));
    expect(next.byId['s2-p1-e1'].childIds.at(-1)).toBe('s1-p1-e1-t1');
    expect(next.byId['s1-p1-e1'].childIds).toHaveLength(4);
  });

  it('cha mất con cuối cùng vẫn giữ ngày đã cộng dồn', () => {
    let next = items;
    for (let u = 1; u <= 3; u++) next = moveItem(next, `s1-p1-e1-t1-u${u}`, 's1-p1-e1-t2');
    const lastChild = next['s1-p1-e1-t1-u4'];
    next = moveItem(next, lastChild.id, 's1-p1-e1-t2');
    const empty = buildTree(next).byId['s1-p1-e1-t1'];
    expect(empty.childIds).toEqual([]);
    expect([empty.start, empty.end]).toEqual([lastChild.start, lastChild.end]);
  });
});

describe('seed cho trạng thái mới', () => {
  it('có đủ 5 trạng thái ở mục cuối nhánh và có Urgent đang hiện', () => {
    expect(new Set(ofType('subtask').map((i) => i.status)).size).toBe(5);
    expect(Object.values(tree.byId).some((n) => n.urgentShown)).toBe(true);
  });
});

describe('seed có ID và key', () => {
  it('mỗi mục một ID', () => {
    expect(new Set(Object.values(items).map((i) => i.uid)).size).toBe(318);
    expect(Object.values(items).every((i) => i.uid! > 0)).toBe(true);
  });

  it('key theo bảng mẫu', () => {
    expect(fullKey(items, 's1-p1-e1-t1-u1')).toBe('CONGVIEC-CONGKH-1-1-1');
    expect(['s1', 's1-p1', 's1-p2', 's2', 's2-p1', 's2-p2'].map((id) => items[id].code)).toEqual([
      'CONGVIEC', 'CONGKH', 'NOIBO', 'CANHAN', 'SUANHA', 'NHATNGU',
    ]);
  });
});
