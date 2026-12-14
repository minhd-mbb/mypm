/** Một bản vẽ Free mindmap: danh sách node phẳng, thứ tự trong mảng là thứ tự giữa anh em. */
import { isId } from '../../../shared/lib/id';

export const MIND_COLORS = ['red', 'orange', 'yellow', 'green', 'blue', 'purple'] as const;
export type MindColor = (typeof MIND_COLORS)[number];

export interface MindNode {
  id: string;
  /** `null`: con của gốc (chính bản vẽ). */
  parentId: string | null;
  name: string;
  note?: string;
  color?: MindColor;
}

export const MAX_NODES = 500;
export const MAX_NAME = 200;
export const MAX_NOTE = 500;
export const MAX_MAPS = 100;
export const MAX_MAP_BYTES = 600_000;
export const NEW_NODE_NAME = 'Ý mới';

/** PostgreSQL không lưu được ký tự NUL. */
const isText = (value: unknown, max: number): value is string =>
  typeof value === 'string' && value.length <= max && !value.includes('\u0000');
export const isName = (value: unknown): value is string => isText(value, MAX_NAME) && value.trim() !== '';

const FIELDS = new Set(['id', 'parentId', 'name', 'note', 'color']);

function isNode(value: unknown): value is MindNode {
  if (typeof value !== 'object' || value === null) return false;
  const { id, parentId, name, note, color } = value as Partial<Record<keyof MindNode, unknown>>;
  return (
    Object.keys(value).every((key) => FIELDS.has(key)) &&
    isId(id) &&
    (parentId === null || isId(parentId)) &&
    isName(name) &&
    (note === undefined || isText(note, MAX_NOTE)) &&
    (color === undefined || MIND_COLORS.includes(color as MindColor))
  );
}

/** Dữ liệu từ API hoặc từ request: sai bất kỳ chỗ nào thì `null`. */
export function parseNodes(value: unknown): MindNode[] | null {
  if (!Array.isArray(value) || value.length > MAX_NODES || !value.every(isNode)) return null;
  const parents = new Map(value.map((node) => [node.id, node.parentId]));
  if (parents.size !== value.length) return null;
  /** Đã đi lên tới gốc được. */
  const rooted = new Set<string>();
  for (const node of value) {
    const path = new Set<string>();
    let id: string | null = node.id;
    while (id !== null && !rooted.has(id)) {
      const parent: string | null | undefined = parents.get(id);
      if (parent === undefined || path.has(id)) return null;
      path.add(id);
      id = parent;
    }
    path.forEach((seen) => rooted.add(seen));
  }
  return value;
}

export const childrenOf = (nodes: readonly MindNode[], parentId: string | null): string[] =>
  nodes.filter((node) => node.parentId === parentId).map((node) => node.id);

/** `id` và toàn bộ cấp dưới. */
export const subtreeOf = (nodes: readonly MindNode[], id: string): string[] => [
  id,
  ...childrenOf(nodes, id).flatMap((child) => subtreeOf(nodes, child)),
];

/** `null`: đã đủ số node. */
export function addChild(nodes: MindNode[], parentId: string | null, id: string): MindNode[] | null {
  return nodes.length >= MAX_NODES ? null : [...nodes, { id, parentId, name: NEW_NODE_NAME }];
}

export function patchNode(
  nodes: MindNode[],
  id: string,
  patch: { name?: string; note?: string; color?: MindColor | null },
): MindNode[] {
  return nodes.map((node) => {
    if (node.id !== id) return node;
    const { note, color, ...rest } = { ...node, ...patch };
    return { ...rest, ...(note ? { note } : {}), ...(color ? { color } : {}) };
  });
}

export function removeBranch(nodes: MindNode[], id: string): MindNode[] {
  const gone = new Set(subtreeOf(nodes, id));
  return nodes.filter((node) => !gone.has(node.id));
}

export interface Removed {
  node: MindNode;
  index: number;
}

/** Các node của một nhánh cùng chỗ đứng, để hoàn tác. */
export function removedBranch(nodes: readonly MindNode[], id: string): Removed[] {
  const gone = new Set(subtreeOf(nodes, id));
  return nodes.flatMap((node, index) => (gone.has(node.id) ? [{ node, index }] : []));
}

/** Trả nhánh về chỗ cũ, giữ mọi thay đổi làm sau khi xóa. Cha không còn thì node về cấp đầu. */
export function restoreBranch(nodes: MindNode[], removed: Removed[]): MindNode[] {
  const next = [...nodes];
  const added = new Set<string>();
  for (const { node, index } of removed) {
    if (next.some((n) => n.id === node.id)) continue;
    next.splice(Math.min(index, next.length), 0, node);
    added.add(node.id);
  }
  if (added.size === 0 || next.length > MAX_NODES) return nodes;
  const ids = new Set(next.map((n) => n.id));
  return next.map((n) => (added.has(n.id) && n.parentId !== null && !ids.has(n.parentId) ? { ...n, parentId: null } : n));
}

/** Chuyển cha, đứng cuối anh em mới. `null`: cha mới nằm trong chính nhánh đó. */
export function moveNode(nodes: MindNode[], id: string, parentId: string | null): MindNode[] | null {
  const node = nodes.find((n) => n.id === id);
  if (!node || (parentId !== null && subtreeOf(nodes, id).includes(parentId))) return null;
  return [...nodes.filter((n) => n.id !== id), { ...node, parentId }];
}

/** Đặt các anh em theo thứ tự `ids`: chỉ tráo chỗ của chính chúng trong mảng. */
export function reorderNodes(nodes: MindNode[], ids: string[]): MindNode[] {
  const byId = new Map(nodes.map((node) => [node.id, node]));
  const listed = new Set(ids);
  let next = 0;
  return nodes.map((node) => (listed.has(node.id) ? byId.get(ids[next++])! : node));
}
