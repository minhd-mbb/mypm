import { describe, expect, it } from 'vitest';
import { searchNodes } from './search';
import { createSeed } from './seed';
import { buildTree } from './tree';

const ID = 's1-p1-e1-t1';
const items = createSeed();
items[ID] = { ...items[ID], name: 'Đối soát Hoá đơn' };
const tree = buildTree(items);
const ids = Object.keys(items);
const found = (query: string, within = ids) => searchNodes(tree, within, query).map((n) => n.id);

describe('searchNodes', () => {
  it.each(['đối soát', 'DOI SOAT', 'hoa don', '  Hóa Đơn  '])('"%s" tìm được, không phân biệt hoa thường và dấu', (query) => {
    expect(found(query)).toContain(ID);
  });

  it('chữ tách dấu (NFD) vẫn khớp', () => {
    expect(found('đối soát'.normalize('NFD'))).toContain(ID);
  });

  it.each(['', '   ', 'không có mục nào tên thế này'])('"%s" cho danh sách rỗng', (query) => {
    expect(found(query)).toEqual([]);
  });

  it('chỉ tìm trong các mục được đưa vào, giữ thứ tự', () => {
    expect(found('doi soat', ['s1', 's1-p1'])).toEqual([]);
  });

  it('tối đa 10 kết quả', () => {
    expect(searchNodes(tree, ids, 'a')).toHaveLength(10);
  });
});
