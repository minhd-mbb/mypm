import { describe, expect, it } from 'vitest';
import {
  addChild,
  childrenOf,
  MAX_NODES,
  moveNode,
  parseNodes,
  patchNode,
  removeBranch,
  removedBranch,
  restoreBranch,
  reorderNodes,
  subtreeOf,
  type MindNode,
} from './doc';

const node = (id: string, parentId: string | null = null, over: Partial<MindNode> = {}): MindNode => ({ id, parentId, name: id, ...over });
const tree = [node('a'), node('b'), node('a1', 'a'), node('a11', 'a1')];
const many = (n: number) => Array.from({ length: n }, (_, i) => node(`n${i}`));

describe('parseNodes', () => {
  it('nhận cây đúng dạng, giữ ghi chú và màu', () => {
    const nodes = [...tree, node('c', null, { note: 'Ghi', color: 'red' })];
    expect(parseNodes(nodes)).toEqual(nodes);
    expect(parseNodes([])).toEqual([]);
    expect(parseNodes(many(MAX_NODES))).toHaveLength(500);
  });

  it.each([
    ['không phải mảng', {}],
    ['mã trùng', [node('a'), node('a')]],
    ['cha không có', [node('a', 'x')]],
    ['vòng', [node('a', 'b'), node('b', 'a')]],
    ['tự làm cha', [node('a', 'a')]],
    ['mã sai dạng', [node('A_B')]],
    ['màu lạ', [{ ...node('a'), color: 'black' }]],
    ['trường lạ', [{ ...node('a'), owner: 'x' }]],
    ['tên trống', [node('a', null, { name: '  ' })]],
    ['tên quá dài', [node('a', null, { name: 'x'.repeat(201) })]],
    ['tên có NUL', [node('a', null, { name: 'a\u0000' })]],
    ['ghi chú quá dài', [node('a', null, { note: 'x'.repeat(501) })]],
    ['quá 500 node', many(501)],
    ['phần tử không phải object', ['a']],
  ])('từ chối %s', (_, value) => {
    expect(parseNodes(value)).toBeNull();
  });
});

describe('thao tác trên cây', () => {
  it('con và cả nhánh', () => {
    expect(childrenOf(tree, null)).toEqual(['a', 'b']);
    expect(childrenOf(tree, 'a')).toEqual(['a1']);
    expect(subtreeOf(tree, 'a')).toEqual(['a', 'a1', 'a11']);
  });

  it('thêm con ở cuối; đủ 500 thì không thêm', () => {
    expect(addChild(tree, 'b', 'm')!.at(-1)).toEqual({ id: 'm', parentId: 'b', name: 'Ý mới' });
    expect(addChild(many(500), null, 'm')).toBeNull();
  });

  it('sửa; ghi chú rỗng và màu null thì bỏ trường', () => {
    const coloured = patchNode(tree, 'b', { name: 'B', note: 'n', color: 'blue' });
    expect(coloured[1]).toEqual({ id: 'b', parentId: null, name: 'B', note: 'n', color: 'blue' });
    expect(patchNode(coloured, 'b', { note: '', color: null })[1]).toEqual({ id: 'b', parentId: null, name: 'B' });
  });

  it('xóa cả nhánh', () => {
    expect(removeBranch(tree, 'a').map((n) => n.id)).toEqual(['b']);
  });

  it('chuyển cha thì xuống cuối; vào chính nhánh mình thì không được', () => {
    const moved = moveNode(tree, 'a1', 'b')!;
    expect(childrenOf(moved, 'b')).toEqual(['a1']);
    expect(childrenOf(moveNode(tree, 'b', 'a')!, 'a')).toEqual(['a1', 'b']);
    expect(moveNode(tree, 'a', 'a11')).toBeNull();
    expect(moveNode(tree, 'a', 'a')).toBeNull();
  });

  it('đổi thứ tự chỉ đổi chỗ các mục được nêu', () => {
    expect(reorderNodes(tree, ['b', 'a']).map((n) => n.id)).toEqual(['b', 'a', 'a1', 'a11']);
  });
});

describe('removedBranch, restoreBranch', () => {
  const nodes = [node('a'), node('a1', 'a'), node('b'), node('c')];

  it('trả lại đúng chỗ', () => {
    const gone = removedBranch(nodes, 'a');
    expect(restoreBranch(removeBranch(nodes, 'a'), gone)).toEqual(nodes);
  });

  it('cha đã bị xóa thì về cấp đầu; node đã có thì bỏ qua', () => {
    const gone = removedBranch(nodes, 'a1');
    expect(restoreBranch([node('b')], gone)).toEqual([node('b'), node('a1')]);
    expect(restoreBranch(nodes, gone)).toEqual(nodes);
  });
});
