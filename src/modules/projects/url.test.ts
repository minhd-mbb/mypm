import { describe, expect, it } from 'vitest';
import { createSeed } from './domain/seed';
import { buildSearch, isViewKey, parseQuery } from './url';

const items = createSeed();

describe('URL module Dự án', () => {
  it('nhận id đang tồn tại', () => {
    expect(parseQuery('?scope=s1-p1&item=s1-p1-e1', items)).toEqual({ scopeId: 's1-p1', itemId: 's1-p1-e1' });
  });

  it.each([
    'khong-ton-tai',
    '__proto__',
    'constructor',
    'toString',
    '<script>alert(1)</script>',
    "s1' OR '1'='1",
    '../../etc/passwd',
    'javascript:alert(1)',
    'a'.repeat(500),
  ])('bỏ giá trị không hợp lệ: %s', (bad) => {
    const search = `?scope=${encodeURIComponent(bad)}&item=${encodeURIComponent(bad)}`;
    expect(parseQuery(search, items)).toEqual({ scopeId: null, itemId: null });
  });

  it('không giữ tham số lạ', () => {
    expect(buildSearch(parseQuery('?scope=s1&redirect=https://evil.example', items))).toBe('?scope=s1');
  });

  it('chỉ nhận view trong danh sách', () => {
    expect(isViewKey('gantt')).toBe(true);
    expect(isViewKey('admin')).toBe(false);
    expect(isViewKey(undefined)).toBe(false);
  });
});

describe('bộ lọc của view Hôm nay trên URL', () => {
  it.each(['urgent', 'overdue', 'due', 'hold', 'stale'])('nhận tab=%s', (tab) => {
    expect(parseQuery(`?tab=${tab}`, {}).tab).toBe(tab);
    expect(buildSearch(parseQuery(`?tab=${tab}`, {}))).toBe(`?tab=${tab}`);
  });

  it.each(['mine', 'constructor', 'URGENT', ''])('giá trị lạ "%s" về Của tôi', (tab) => {
    expect(parseQuery(`?tab=${tab}`, {}).tab).toBeUndefined();
  });
});
