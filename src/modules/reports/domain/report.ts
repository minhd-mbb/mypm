/** Gộp các lần check-in của một kỳ thành bảng công việc × ngày và nhật ký. Ngày giờ theo giờ máy. */
import { isoOfLocalDate } from '../../../shared/lib/dates';
import type { CheckInRow, ItemType, Tree } from '../../projects';

export interface GridRow {
  itemId: string;
  name: string;
  /** Đường dẫn đầy đủ từ Space. */
  path: string;
  type: ItemType;
  /** 0 là hàng đầu bảng: Space, hoặc node đang chọn. */
  depth: number;
  /** Mã các cấp trên có trong bảng, từ hàng đầu xuống cha trực tiếp. */
  ancestors: string[];
  /** Có hàng cấp dưới trong báo cáo này. */
  hasChildren: boolean;
  /** Đường nối của từng cấp: còn anh em phía dưới thì đường dọc đi tiếp. Dài bằng `depth`. */
  lines: boolean[];
  /** Số lần của từng ngày trong kỳ, gồm của mục và mọi cấp dưới. */
  counts: number[];
  total: number;
  /** Ngày mục có check-in của chính nó, không tính cấp dưới. */
  direct: boolean[];
}

export interface JournalEntry {
  id: number;
  itemId: string;
  name: string;
  path: string;
  /** Mã từ Space xuống chính mục: lọc theo cấp trên thì gồm cả cấp dưới. */
  chain: string[];
  day: string;
  /** HH:mm. */
  time: string;
  note: string;
}

export interface Report {
  total: number;
  activeDays: number;
  itemCount: number;
  dayTotals: number[];
  rows: GridRow[];
  journal: JournalEntry[];
}

export interface JournalFilter {
  itemId?: string;
  day?: string;
}

const pad = (n: number) => String(n).padStart(2, '0');

interface Place {
  name: string;
  type: ItemType;
  chain: string[];
  path: string;
}

/** Chỗ đứng của mọi mục trong cây, theo thứ tự duyệt từ trên xuống. */
function places(tree: Tree): Map<string, Place> {
  const result = new Map<string, Place>();
  const visit = (id: string, names: string[], above: string[]) => {
    const node = tree.byId[id];
    const path = [...names, node.name];
    const chain = [...above, id];
    result.set(id, { name: node.name, type: node.type, chain, path: path.join(' / ') });
    for (const child of node.childIds) visit(child, path, chain);
  };
  for (const id of tree.rootIds) visit(id, [], []);
  return result;
}

/** Hàng của bảng: mục có check-in của mình hoặc của cấp dưới, theo thứ tự cây. `base`: số cấp trên bị cắt. */
function gridRows(
  where: Map<string, Place>,
  counts: Map<string, number[]>,
  own: Map<string, boolean[]>,
  base: number,
  subtasks: boolean,
): GridRow[] {
  const rows: GridRow[] = [];
  for (const [itemId, place] of where) {
    const count = counts.get(itemId);
    if (!count || (!subtasks && place.type === 'subtask')) continue;
    rows.push({
      itemId,
      name: place.name,
      path: place.path,
      type: place.type,
      depth: place.chain.length - 1 - base,
      ancestors: place.chain.slice(base, -1),
      hasChildren: false,
      lines: [],
      counts: count,
      total: count.reduce((sum, n) => sum + n, 0),
      direct: own.get(itemId) ?? count.map(() => false),
    });
  }
  const parent = (row: GridRow) => row.ancestors[row.ancestors.length - 1] ?? '';
  const lastChild = new Map(rows.map((row) => [parent(row), row.itemId]));
  for (const row of rows) {
    row.hasChildren = lastChild.has(row.itemId);
    const chain = [...row.ancestors, row.itemId];
    row.lines = row.ancestors.map((above, index) => lastChild.get(above) !== chain[index + 1]);
  }
  return rows;
}

/** Cấp từ Epic trở xuống: chọn những cấp này thì bảng hiện tới Subtask. */
const SUBTASK_SCOPES: ReadonlySet<ItemType> = new Set(['epic', 'task', 'subtask']);

/**
 * `rows` mới trước; dòng của mục không có trong cây hoặc ngoài các ngày của kỳ bị bỏ. `scopeId`: chỉ tính node này và
 * cấp dưới; mã không có trong cây thì tính tất cả.
 */
export function buildReport(rows: CheckInRow[], tree: Tree, days: string[], scopeId: string | null = null): Report {
  const where = places(tree);
  const scope = scopeId === null ? undefined : where.get(scopeId);
  const base = scope ? scope.chain.length - 1 : 0;
  const own = new Map<string, boolean[]>();
  const column = new Map(days.map((day, index) => [day, index]));
  const dayTotals = days.map(() => 0);
  const counts = new Map<string, number[]>();
  const journal: JournalEntry[] = [];
  const checked = new Set<string>();

  for (const row of [...rows].sort((a, b) => Date.parse(b.at) - Date.parse(a.at) || b.id - a.id)) {
    const place = where.get(row.itemId);
    const date = new Date(row.at);
    const day = isoOfLocalDate(date);
    const index = column.get(day);
    if (!place || index === undefined || (scope && place.chain[base] !== scopeId)) continue;
    // Cộng cho mục và mọi cấp trên của nó, tới node đang chọn.
    for (const id of place.chain.slice(base)) {
      let count = counts.get(id);
      if (!count) counts.set(id, (count = days.map(() => 0)));
      count[index]++;
    }
    let direct = own.get(row.itemId);
    if (!direct) own.set(row.itemId, (direct = days.map(() => false)));
    direct[index] = true;
    checked.add(row.itemId);
    dayTotals[index]++;
    journal.push({
      id: row.id,
      itemId: row.itemId,
      name: place.name,
      path: place.path,
      chain: place.chain,
      day,
      time: `${pad(date.getHours())}:${pad(date.getMinutes())}`,
      note: row.note,
    });
  }

  return {
    total: journal.length,
    activeDays: dayTotals.filter((n) => n > 0).length,
    itemCount: checked.size,
    dayTotals,
    rows: gridRows(where, counts, own, base, !!scope && SUBTASK_SCOPES.has(scope.type)),
    journal,
  };
}

/** Mở sẵn mọi hàng có trong bảng; người dùng đổi thì theo `open`. */
export const isOpen = (row: GridRow, open: Record<string, boolean>): boolean => open[row.itemId] ?? true;

/** Các hàng đang hiện: mọi cấp trên của hàng đều mở. */
export function visibleRows(rows: GridRow[], open: Record<string, boolean>): GridRow[] {
  const closed = new Set(rows.filter((row) => !isOpen(row, open)).map((row) => row.itemId));
  return rows.filter((row) => !row.ancestors.some((id) => closed.has(id)));
}

export const filterJournal = (journal: JournalEntry[], { itemId, day }: JournalFilter): JournalEntry[] =>
  journal.filter((entry) => (!itemId || entry.chain.includes(itemId)) && (!day || entry.day === day));

/** Gộp các dòng liền nhau cùng ngày (đầu vào đã xếp theo thời gian). */
export function journalByDay(journal: JournalEntry[]): { day: string; entries: JournalEntry[] }[] {
  const groups: { day: string; entries: JournalEntry[] }[] = [];
  for (const entry of journal) {
    const last = groups[groups.length - 1];
    if (last?.day === entry.day) last.entries.push(entry);
    else groups.push({ day: entry.day, entries: [entry] });
  }
  return groups;
}
