/** Quy tắc cây folder của Notes: tối đa `MAX_DEPTH` cấp dưới gốc. */
import { isId } from '../../../shared/lib/id';
import { isFolderName, MAX_DEPTH, type Folder } from './types';

export const childrenOf = (folders: Folder[], parentId: string | null): Folder[] =>
  folders.filter((f) => f.parentId === parentId).sort((a, b) => a.name.localeCompare(b.name, 'vi'));

/** Từ cấp 1 tới folder `id`; gốc Notes không nằm trong đường dẫn. */
export function pathTo(folders: Folder[], id: string | null): Folder[] {
  const byId = new Map(folders.map((f) => [f.id, f]));
  const path: Folder[] = [];
  // `!path.includes` chặn dữ liệu vòng lặp làm treo trang.
  for (let f = id ? byId.get(id) : undefined; f && !path.includes(f); f = f.parentId ? byId.get(f.parentId) : undefined) {
    path.unshift(f);
  }
  return path;
}

export const depthOf = (folders: Folder[], id: string | null): number => pathTo(folders, id).length;

/** Mã của folder `id` và mọi folder bên dưới. */
export function subtreeOf(folders: Folder[], id: string): string[] {
  const found = [id];
  for (let i = 0; i < found.length; i++) {
    for (const f of folders) if (f.parentId === found[i] && !found.includes(f.id)) found.push(f.id);
  }
  return found;
}

export const canCreateIn = (folders: Folder[], parentId: string | null): boolean => depthOf(folders, parentId) < MAX_DEPTH;

export function canMoveFolder(folders: Folder[], id: string, parentId: string | null): boolean {
  const exists = (target: string) => folders.some((f) => f.id === target);
  if (!exists(id) || (parentId !== null && !exists(parentId))) return false;
  const moving = subtreeOf(folders, id);
  if (parentId !== null && moving.includes(parentId)) return false;
  const own = depthOf(folders, id);
  const height = Math.max(...moving.map((child) => depthOf(folders, child))) - own + 1;
  return depthOf(folders, parentId) + height <= MAX_DEPTH;
}

export function countInside(folders: Folder[], id: string): { folders: number; notes: number } {
  const inside = new Set(subtreeOf(folders, id));
  const notes = folders.reduce((sum, f) => (inside.has(f.id) ? sum + f.noteCount : sum), 0);
  return { folders: inside.size - 1, notes };
}

/** Phản hồi API: sai bất kỳ chỗ nào thì `null`. */
export function parseFolders(value: unknown): Folder[] | null {
  if (!Array.isArray(value)) return null;
  const folders: Folder[] = [];
  for (const entry of value) {
    const { id, parentId, name, noteCount } = (entry ?? {}) as Partial<Record<keyof Folder, unknown>>;
    if (!isId(id) || !(parentId === null || isId(parentId)) || !isFolderName(name)) return null;
    if (!Number.isSafeInteger(noteCount) || (noteCount as number) < 0) return null;
    folders.push({ id, parentId, name, noteCount: noteCount as number });
  }
  const parents = new Map(folders.map((f) => [f.id, f.parentId]));
  if (parents.size !== folders.length) return null;
  for (const f of folders) {
    const seen = new Set<string>();
    for (let id: string | null = f.id; id !== null; ) {
      const parent: string | null | undefined = parents.get(id);
      if (parent === undefined || seen.has(id)) return null;
      seen.add(id);
      id = parent;
    }
  }
  return folders;
}
