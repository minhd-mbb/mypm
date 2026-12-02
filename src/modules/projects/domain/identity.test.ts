import { describe, expect, it } from 'vitest';
import { assignIdentity, cleanCode, CODE_PATTERNS, fullKey, isValidCode, nextChildNo } from './identity';
import { createSeed } from './seed';
import { setSubtreeStatus } from './status';
import { moveItem, shiftSubtree } from './tree';
import type { Item, Items, ItemType } from './types';

const item = (id: string, type: ItemType, parentId: string | null, patch: Partial<Item> = {}): Item => ({
  id,
  type,
  parentId,
  name: id,
  description: '',
  start: '2026-09-01',
  end: '2026-09-02',
  status: 'todo',
  ...patch,
});

const toItems = (list: Item[]): Items => Object.fromEntries(list.map((i) => [i.id, i]));

/** Một nhánh đủ năm cấp, dùng mã giống dữ liệu mẫu. */
const branch = (): Item[] => [
  item('s1', 'space', null),
  item('s1-p1', 'project', 's1'),
  item('e', 'epic', 's1-p1'),
  item('t', 'task', 'e'),
  item('u', 'subtask', 't'),
];

const uids = (items: Items) => Object.values(items).map((i) => i.uid!);

describe('assignIdentity', () => {
  it('ghép key đủ năm cấp', () => {
    const { items } = assignIdentity(toItems(branch()));
    expect(['s1', 's1-p1', 'e', 't', 'u'].map((id) => fullKey(items, id))).toEqual([
      'CONGVIEC',
      'CONGVIEC-CONGKH',
      'CONGVIEC-CONGKH-1',
      'CONGVIEC-CONGKH-1-1',
      'CONGVIEC-CONGKH-1-1-1',
    ]);
  });

  it('cấp uid duy nhất, cha trước con dù thứ tự lưu lộn xộn', () => {
    const { items, lastUid } = assignIdentity(toItems([...branch()].reverse()));
    expect(['s1', 's1-p1', 'e', 't', 'u'].map((id) => items[id].uid)).toEqual([1, 2, 3, 4, 5]);
    expect(lastUid).toBe(5);
  });

  it('chạy lại không đổi gì', () => {
    const first = assignIdentity(toItems(branch()));
    expect(assignIdentity(first.items, first.lastUid)).toEqual(first);
  });

  it('chỉ ghi trường đúng cấp', () => {
    const { items } = assignIdentity(toItems(branch()));
    expect([items.s1.no, items.s1.lastChildNo, items.e.code, items.u.lastChildNo]).toEqual(Array(4).fill(undefined));
    expect([items['s1-p1'].lastChildNo, items.e.lastChildNo, items.t.lastChildNo]).toEqual([1, 1, 1]);
  });

  it('giữ giá trị đã có, kể cả bộ đếm lớn hơn số con', () => {
    const list = branch();
    list[0] = { ...list[0], uid: 40, code: 'ABC' };
    list[2] = { ...list[2], no: 7, lastChildNo: 9 };
    // Con cũng đã có số, nên bộ đếm không phải tăng.
    list[3] = { ...list[3], no: 2 };
    const { items } = assignIdentity(toItems(list));
    expect([items.s1.uid, items.s1.code, items.e.no, items.e.lastChildNo]).toEqual([40, 'ABC', 7, 9]);
    expect(items['s1-p1'].lastChildNo).toBe(7);
  });

  it.each([0, 3, 100])('uid mới lớn hơn mọi uid đang dùng và lastUid=%i', (given) => {
    const list = branch();
    list[4] = { ...list[4], uid: 50 };
    const { items, lastUid } = assignIdentity(toItems(list), given);
    expect(Math.min(...uids(items).filter((n) => n !== 50))).toBeGreaterThan(Math.max(50, given));
    expect(lastUid).toBe(Math.max(...uids(items), given));
  });

  it('sửa trùng uid, số và code: mục đứng sau nhận giá trị mới', () => {
    const list = [
      item('s1', 'space', null, { uid: 1, code: 'ABC' }),
      item('s2', 'space', null, { uid: 1, code: 'ABC' }),
      item('s1-p1', 'project', 's1', { code: 'XYZ' }),
      item('e1', 'epic', 's1-p1', { no: 2 }),
      item('e2', 'epic', 's1-p1', { no: 2 }),
    ];
    const { items } = assignIdentity(toItems(list));
    expect(Object.keys(items)).toHaveLength(5);
    expect(new Set(uids(items)).size).toBe(5);
    expect(items.s1.uid).toBe(1);
    expect([items.s1.code, items.s2.code === 'ABC']).toEqual(['ABC', false]);
    expect([items.e1.no, items.e2.no]).toEqual([2, 3]);
  });

  it('object ngoài bảng mẫu nhận cụm chữ chưa dùng', () => {
    const list = [item('x', 'space', null, { code: 'A' }), item('y', 'space', null), item('z', 'space', null)];
    const { items } = assignIdentity(toItems(list));
    const codes = [items.x.code!, items.y.code!, items.z.code!];
    expect(new Set(codes).size).toBe(3);
    codes.forEach((code) => expect(code).toMatch(CODE_PATTERNS.space));
  });

  it('không lấy code mẫu đã có object khác dùng', () => {
    const list = [item('x', 'space', null, { code: 'CONGVIEC' }), item('s1', 'space', null)];
    const { items } = assignIdentity(toItems(list));
    expect(items.x.code).toBe('CONGVIEC');
    expect(items.s1.code).not.toBe('CONGVIEC');
  });
});

describe('nextChildNo', () => {
  it('cha chưa có con thì bắt đầu từ 1', () => {
    expect(nextChildNo(toItems([item('p', 'project', null)]), 'p')).toBe(1);
  });

  it('lấy số lớn nhất đã cấp cộng một', () => {
    const items = toItems([item('p', 'project', null, { lastChildNo: 4 }), item('e', 'epic', 'p', { no: 6 })]);
    expect(nextChildNo(items, 'p')).toBe(7);
    expect(nextChildNo({ p: items.p }, 'p')).toBe(5);
  });
});

describe('chuyển cha', () => {
  const EPIC1 = 's1-p1-e1';
  const EPIC2 = 's1-p1-e2';
  const TASK = `${EPIC1}-t1`;
  const SUB = `${TASK}-u1`;
  const seed = createSeed();
  const key = (items: Items, id: string) => fullKey(items, id);

  it('mục được chuyển nhận số kế tiếp ở cha mới, cấp dưới đổi phần đầu', () => {
    const next = moveItem(seed, TASK, EPIC2);
    expect(key(next, TASK)).toBe('CONGVIEC-CONGKH-2-6');
    expect(key(next, SUB)).toBe('CONGVIEC-CONGKH-2-6-1');
    expect(next[EPIC2].lastChildNo).toBe(6);
    expect(next[TASK].uid).toBe(seed[TASK].uid);
  });

  it('chuyển đi rồi chuyển về nhận số mới, không lấy lại số cũ', () => {
    const back = moveItem(moveItem(seed, TASK, EPIC2), TASK, EPIC1);
    expect(key(back, TASK)).toBe('CONGVIEC-CONGKH-1-6');
  });

  it('cha hết con vẫn giữ bộ đếm', () => {
    let next = seed;
    for (let t = 1; t <= 5; t++) next = moveItem(next, `${EPIC1}-t${t}`, EPIC2);
    expect(next[EPIC1].lastChildNo).toBe(5);
    next = moveItem(next, `${EPIC2}-t1`, EPIC1);
    expect(key(next, `${EPIC2}-t1`)).toBe('CONGVIEC-CONGKH-1-6');
  });

  it('Project sang Space khác giữ project key, quay về ra key ban đầu', () => {
    const away = moveItem(seed, 's1-p1', 's2');
    expect(key(away, 's1-p1')).toBe('CANHAN-CONGKH');
    expect(key(away, SUB)).toBe('CANHAN-CONGKH-1-1-1');
    expect(key(moveItem(away, 's1-p1', 's1'), SUB)).toBe(key(seed, SUB));
  });

  it('các thao tác khác không đổi ID và key', () => {
    const changed = shiftSubtree(setSubtreeStatus(seed, EPIC1, 'cancelled').items, 's1', 3);
    for (const id of Object.keys(seed)) {
      expect([changed[id].uid, key(changed, id)]).toEqual([seed[id].uid, key(seed, id)]);
    }
  });
});

describe('quy tắc key theo cấp', () => {
  it.each(['A', 'A1', '2026', 'ABCDEF123456'])('Project nhận %s', (code) => {
    expect(isValidCode('project', code)).toBe(true);
  });

  it.each(['', 'ABCDEF1234567', 'a', 'A B', 'A-1', 'DỰ'])('Project từ chối "%s"', (code) => {
    expect(isValidCode('project', code)).toBe(false);
  });

  it('Space vẫn chỉ nhận 1–8 chữ cái', () => {
    expect(isValidCode('space', 'CONGVIEC')).toBe(true);
    expect(isValidCode('space', 'A1')).toBe(false);
    expect(isValidCode('space', 'ABCDEFGHI')).toBe(false);
  });

  it('làm sạch: viết hoa và bỏ ký tự lạ trước rồi mới cắt độ dài', () => {
    expect(cleanCode('project', 'abc - def 2026 xyz')).toBe('ABCDEF2026XY');
    expect(cleanCode('project', 'dự án 1')).toBe('DN1');
    expect(cleanCode('space', 'ab1 c-def ghij')).toBe('ABCDEFGH');
  });
});
