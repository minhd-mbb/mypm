import type { Item, Items, ItemType } from './types';

/** Loại mục dùng key chữ. */
export type CodeType = 'space' | 'project';

/** Phần chữ của Space key và Project key: mỗi cấp một quy tắc, dùng chung cho giao diện, API, database. */
export const CODE_MAX: Record<CodeType, number> = { space: 8, project: 12 };
export const CODE_PATTERNS: Record<CodeType, RegExp> = { space: /^[A-Z]{1,8}$/, project: /^[A-Z0-9]{1,12}$/ };
const CODE_REJECTED: Record<CodeType, RegExp> = { space: /[^A-Z]/g, project: /[^A-Z0-9]/g };

/** Cấp khác Project theo quy tắc của Space. */
export const isValidCode = (type: ItemType, code: string): boolean =>
  CODE_PATTERNS[type === 'project' ? 'project' : 'space'].test(code);

/** Chữ người dùng gõ hoặc dán thành key: viết hoa, bỏ ký tự lạ rồi mới cắt độ dài. */
export const cleanCode = (type: CodeType, raw: string): string =>
  raw.toUpperCase().replace(CODE_REJECTED[type], '').slice(0, CODE_MAX[type]);

/** Key đặt sẵn cho Space, Project của dữ liệu mẫu, theo mã `id`. */
const SEED_CODES: Record<string, string> = {
  s1: 'CONGVIEC',
  's1-p1': 'CONGKH',
  's1-p2': 'NOIBO',
  s2: 'CANHAN',
  's2-p1': 'SUANHA',
  's2-p2': 'NHATNGU',
};

/** Space, Project dùng chữ; Epic trở xuống dùng số theo cha. */
const hasCode = (type: ItemType) => type === 'space' || type === 'project';

function childrenByParent(items: Items): Map<string | null, string[]> {
  const children = new Map<string | null, string[]>();
  for (const item of Object.values(items)) {
    const list = children.get(item.parentId);
    if (list) list.push(item.id);
    else children.set(item.parentId, [item.id]);
  }
  return children;
}

const maxNo = (items: Items, ids: readonly string[]) => ids.reduce((max, id) => Math.max(max, items[id].no ?? 0), 0);

/** Số sẽ cấp cho con mới của một cha: lớn hơn mọi số đã từng cấp. */
export function nextChildNo(items: Items, parentId: string): number {
  const children = childrenByParent(items).get(parentId) ?? [];
  return Math.max(items[parentId].lastChildNo ?? 0, maxNo(items, children)) + 1;
}

/** Cụm chữ A, B… Z, AA… đầu tiên chưa ai dùng. */
function unusedCode(taken: Set<string>): string {
  for (let n = 1; ; n++) {
    let code = '';
    for (let rest = n; rest > 0; rest = Math.floor((rest - 1) / 26)) {
      code = String.fromCharCode(65 + ((rest - 1) % 26)) + code;
    }
    if (!taken.has(code)) return code;
  }
}

/**
 * Bổ sung ID, key còn thiếu và sửa giá trị trùng; giá trị đã có được giữ. Cùng một đầu vào luôn cho
 * cùng kết quả: duyệt theo cây, cha trước con, con theo thứ tự đang lưu.
 */
export function assignIdentity(items: Items, lastUid = 0): { items: Items; lastUid: number } {
  const next: Items = { ...items };
  const children = childrenByParent(items);
  const order: string[] = [];
  const visit = (id: string) => {
    order.push(id);
    children.get(id)?.forEach(visit);
  };
  children.get(null)?.forEach(visit);

  const patch = (id: string, change: Partial<Item>) => {
    next[id] = { ...next[id], ...change };
  };

  // Lấy giá trị lớn nhất đang dùng trước khi cấp cái còn thiếu.
  let uid = order.reduce((max, id) => Math.max(max, items[id].uid ?? 0), lastUid);
  const seenUids = new Set<number>();
  const takenCodes = new Set(order.map((id) => items[id].code).filter((code) => code !== undefined));
  const seenCodes = new Set<string>();

  for (const id of order) {
    const item = items[id];
    if (item.uid === undefined || seenUids.has(item.uid)) patch(id, { uid: ++uid });
    seenUids.add(next[id].uid!);

    if (hasCode(item.type)) {
      if (item.code === undefined || seenCodes.has(item.code)) {
        const preferred = SEED_CODES[id];
        const code = preferred && !takenCodes.has(preferred) ? preferred : unusedCode(takenCodes);
        takenCodes.add(code);
        patch(id, { code });
      }
      seenCodes.add(next[id].code!);
    }

    // Space chỉ có con là Project, vốn dùng chữ nên không cần đánh số.
    const childIds = children.get(id) ?? [];
    if (item.type === 'space') continue;
    let counter = Math.max(item.lastChildNo ?? 0, maxNo(items, childIds));
    const seenNos = new Set<number>();
    for (const childId of childIds) {
      const { no } = items[childId];
      if (no === undefined || seenNos.has(no)) patch(childId, { no: ++counter });
      seenNos.add(next[childId].no!);
    }
    if (counter > 0) patch(id, { lastChildNo: counter });
  }
  return { items: next, lastUid: uid };
}

/** Key đầy đủ, ghép từ gốc xuống: `ABC-XYZ-2-3-1`. */
export function fullKey(items: Items, id: string): string {
  const parts: string[] = [];
  for (let item: Item | undefined = items[id]; item; item = item.parentId ? items[item.parentId] : undefined) {
    parts.unshift(String((hasCode(item.type) ? item.code : item.no) ?? '?'));
  }
  return parts.join('-');
}
