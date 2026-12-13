export interface TreeGuide {
  depth: number;
  /** Với tổ tiên ở cấp 1 đến `depth - 1`: còn anh em phía dưới thì đường dọc của nó chạy tiếp qua dòng này. */
  rails: boolean[];
  /** Dòng là con cuối của cha: đường nối dừng ở góc. */
  last: boolean;
}

/** Đường kẻ cây cho một danh sách dòng phẳng theo đúng thứ tự đang hiện, từ cấp của từng dòng. */
export function treeGuides(depths: readonly number[]): TreeGuide[] {
  const result: TreeGuide[] = new Array(depths.length);
  /** `more[d]`: phía dưới còn một dòng cấp `d` trong cùng nhánh. Đi từ dưới lên. */
  const more: boolean[] = [];
  for (let i = depths.length - 1; i >= 0; i--) {
    const depth = depths[i];
    const rails: boolean[] = [];
    for (let level = 1; level < depth; level++) rails.push(!!more[level]);
    result[i] = { depth, rails, last: !more[depth] };
    more[depth] = true;
    more.length = depth + 1;
  }
  return result;
}
