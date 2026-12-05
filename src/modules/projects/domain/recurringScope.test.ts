import { describe, expect, it } from 'vitest';
import { assignableItems, defaultAssignee, shownIn } from './recurringScope';
import { createSeed } from './seed';
import type { Items } from './types';

const items = createSeed();
const childOf = (parentId: string) => Object.values(items).find((item) => item.parentId === parentId)!.id;
const EPIC = childOf('s1-p1');
const TASK = childOf(EPIC);
const at = (itemId: string | null, scope: string | null, all: Items = items) => shownIn({ itemId }, all, scope);

describe('shownIn', () => {
  it.each([
    ['MyPM', null, true, false],
    ['Space chứa', 's1', true, false],
    ['đúng Project', 's1-p1', true, true],
    ['Epic bên trong', EPIC, true, true],
    ['Task bên trong', TASK, true, true],
    ['Project khác cùng Space', 's1-p2', true, false],
    ['Space khác', 's2', false, false],
  ])('đang chọn %s', (_, scope, spaceTask, projectTask) => {
    expect(at('s1', scope)).toBe(spaceTask);
    expect(at('s1-p1', scope)).toBe(projectTask);
  });

  it('việc chưa gán hiện ở mọi nơi', () => {
    for (const scope of [null, 's1', 's2', TASK]) expect(at(null, scope)).toBe(true);
  });

  it('mục không còn thấy được thì ẩn', () => {
    expect(at('khong-co', null)).toBe(false);
    expect(at('constructor', 's1')).toBe(false);
  });

  it('Project chuyển sang Space khác thì việc đi theo', () => {
    const moved = { ...items, 's1-p1': { ...items['s1-p1'], parentId: 's2' } };
    expect(at('s1-p1', 's1-p1', moved)).toBe(true);
    expect(at('s2', 's1-p1', moved)).toBe(true);
    expect(at('s1', 's1-p1', moved)).toBe(false);
  });
});

describe('mục gán', () => {
  const framed: Items = { ...items, s1: { ...items.s1, frame: true } };

  it('mặc định: Project đang mở, hoặc Space đang chọn; ở MyPM để trống', () => {
    expect(defaultAssignee(items, TASK)).toBe('s1-p1');
    expect(defaultAssignee(items, 's1-p2')).toBe('s1-p2');
    expect(defaultAssignee(items, 's1')).toBe('s1');
    expect(defaultAssignee(items, null)).toBe('');
  });

  it('Space khung không gán được', () => {
    expect(defaultAssignee(framed, 's1')).toBe('');
    expect(defaultAssignee(framed, 's1-p1')).toBe('s1-p1');
    expect(assignableItems(framed).map((item) => item.id)).not.toContain('s1');
  });

  it('chỉ Space và Project, Space đứng trước các Project của nó', () => {
    const list = assignableItems(items);
    expect(list.every((item) => item.type === 'space' || item.type === 'project')).toBe(true);
    expect(list.slice(0, 2).map((item) => item.id)).toEqual(['s1', 's1-p1']);
  });
});
