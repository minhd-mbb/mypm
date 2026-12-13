/** Sửa ô trên bảng Excel. Bản nháp là danh sách sửa đổi, áp lại lên dữ liệu đang có bằng quy tắc sẵn có. */
import { dayCount } from '../../../shared/lib/dates';
import { MAX_ASSIGNEE_LENGTH, MAX_DESCRIPTION_LENGTH, MAX_NAME_LENGTH } from './changes';
import { setLeafProgress, withStatus } from './progress';
import { setSubtreeStatus, setUrgent } from './status';
import { buildTree, changeDuration, changeStart, progressPercent, setLeafDates, setRange } from './tree';
import {
  isClosed,
  PARENT_STATUSES,
  STATUS_LABEL,
  STATUSES,
  type Computed,
  type Items,
  type ParentStatus,
  type Status,
} from './types';
import { isDate } from './validate';

/** Các cột sửa được, theo thứ tự trên bảng. */
export const SHEET_FIELDS = ['name', 'assignee', 'description', 'status', 'urgent', 'start', 'end', 'days', 'percent'] as const;
export type SheetField = (typeof SHEET_FIELDS)[number];
export type CellValue = string | number | boolean;

export interface Edit {
  id: string;
  field: SheetField;
  value: CellValue;
}

/** Sửa liên tiếp một ô (đang gõ) thì chỉ giữ lần cuối. */
export function addEdit(edits: readonly Edit[], edit: Edit): Edit[] {
  const last = edits.at(-1);
  const same = last?.id === edit.id && last.field === edit.field;
  return [...(same ? edits.slice(0, -1) : edits), edit];
}

export function canEdit(node: Computed, field: SheetField, edit: boolean): boolean {
  if (!edit) return false;
  const isParent = node.childIds.length > 0;
  if (field === 'percent') return !isParent && node.status !== 'cancelled';
  if (field === 'urgent') return !isClosed(node.status);
  if (field === 'days') return !!node.start;
  // Cha chưa có ngày nào thì không có khoảng để co giãn.
  if (field === 'start' || field === 'end') return !isParent || !!node.start || !!node.end;
  return true;
}

export function cellValue(node: Computed, field: SheetField): CellValue {
  switch (field) {
    case 'name':
      return node.name;
    case 'assignee':
      return node.assignee ?? '';
    case 'description':
      return node.description;
    case 'status':
      return node.status;
    case 'urgent':
      return node.urgentShown;
    case 'start':
      return node.start ?? '';
    case 'end':
      return node.end ?? '';
    case 'days':
      return dayCount(node.start, node.end) ?? '';
    case 'percent':
      return progressPercent(node) ?? '';
  }
}

const TEXT_LIMIT = { name: MAX_NAME_LENGTH, assignee: MAX_ASSIGNEE_LENGTH, description: MAX_DESCRIPTION_LENGTH };

/** Không đổi được gì (mục đã mất, giá trị không hợp lệ) thì trả đúng `items`. */
export function applyEdit(items: Items, { id, field, value }: Edit): Items {
  const item = items[id];
  if (!item) return items;
  const isParent = () => Object.values(items).some((c) => c.parentId === id);
  switch (field) {
    case 'name':
    case 'assignee':
    case 'description': {
      const raw = String(value).slice(0, TEXT_LIMIT[field]);
      const text = field === 'description' ? raw : raw.trim();
      if ((field === 'name' && !text) || text === (item[field] ?? '')) return items;
      return { ...items, [id]: { ...item, [field]: text } };
    }
    case 'status': {
      const status = value as Status;
      if (!STATUSES.includes(status)) return items;
      if (!isParent()) return item.status === status ? items : { ...items, [id]: withStatus(item, status) };
      if (!PARENT_STATUSES.includes(status as ParentStatus)) return items;
      const result = setSubtreeStatus(items, id, status as ParentStatus);
      return Object.keys(result.previous).length ? result.items : items;
    }
    case 'urgent': {
      if (isClosed(buildTree(items).byId[id].status)) return items;
      if (!isParent() && !!item.urgent === value) return items;
      return setUrgent(items, id, value === true);
    }
    case 'start':
      return changeStart(items, id, String(value));
    case 'end': {
      const end = String(value) || undefined;
      if (!isParent()) return setLeafDates(items, id, item.start, end);
      return end ? setRange(items, id, buildTree(items).byId[id].start, end) : items;
    }
    case 'days':
      return changeDuration(items, id, Number(value));
    case 'percent':
      return value === '' ? items : setLeafProgress(items, id, Number(value));
  }
}

export const applyEdits = (items: Items, edits: readonly Edit[]): Items => edits.reduce(applyEdit, items);

/** Chữ copy từ Excel: ô cách nhau bằng tab, ô nhiều dòng nằm trong ngoặc kép. */
export function parseBlock(text: string): string[][] {
  const source = text.replace(/\r\n?/g, '\n').replace(/\n$/, '');
  const rows: string[][] = [[]];
  const cell = /("(?:[^"]|"")*"(?=[\t\n]|$)|[^\t\n]*)([\t\n]|$)/y;
  for (;;) {
    const [, raw, separator] = cell.exec(source)!;
    const quoted = raw.length > 1 && raw.startsWith('"') && raw.endsWith('"');
    rows.at(-1)!.push(quoted ? raw.slice(1, -1).replaceAll('""', '"') : raw);
    if (!separator) return rows;
    if (separator === '\n') rows.push([]);
  }
}

const YES = ['urgent', 'x', '1', 'true', 'có'];
const NO = ['', '0', 'false', 'không'];

/** Đổi chữ dán vào thành giá trị của cột; `null` khi không hiểu. */
export function parseCell(field: SheetField, text: string): CellValue | null {
  if (field === 'name' || field === 'assignee' || field === 'description') {
    return field === 'name' && !text.trim() ? null : text;
  }
  const value = text.trim().toLowerCase();
  switch (field) {
    case 'status':
      return STATUSES.find((s) => s === value || STATUS_LABEL[s].toLowerCase() === value) ?? null;
    case 'urgent':
      return YES.includes(value) ? true : NO.includes(value) ? false : null;
    case 'start':
    case 'end': {
      if (!value) return '';
      const [, day, month, year] = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(value) ?? [];
      const iso = year ? `${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}` : value;
      return isDate(iso) ? iso : null;
    }
    default: {
      const digits = field === 'percent' ? value.replace(/\s*%$/, '') : value;
      return /^\d+$/.test(digits) ? Number(digits) : null;
    }
  }
}

/**
 * Điền khối dán từ ô đang đứng sang phải, xuống dưới theo thứ tự dòng `ids`. Ô ngoài bảng, không sửa được hoặc
 * giá trị sai thì bỏ qua và đếm. Trạng thái của mục có cấp dưới cần xác nhận nên không đặt bằng cách dán.
 */
export function planPaste(
  items: Items,
  ids: readonly string[],
  from: { row: number; field: SheetField },
  block: readonly (readonly string[])[],
  mayEdit: (id: string) => boolean,
): { edits: Edit[]; skipped: number } {
  const edits: Edit[] = [];
  let skipped = 0;
  let draft = items;
  let tree = buildTree(draft);
  const first = SHEET_FIELDS.indexOf(from.field);
  block.forEach((cells, r) =>
    cells.forEach((text, c) => {
      const id = ids[from.row + r];
      const field = SHEET_FIELDS[first + c];
      const node = id ? tree.byId[id] : undefined;
      const value = field ? parseCell(field, text) : null;
      if (!node || value === null) {
        skipped++;
        return;
      }
      if (cellValue(node, field) === value) return;
      const allowed = canEdit(node, field, mayEdit(id)) && !(field === 'status' && node.childIds.length > 0);
      const next = allowed ? applyEdit(draft, { id, field, value }) : draft;
      if (next === draft) {
        skipped++;
        return;
      }
      draft = next;
      tree = buildTree(draft);
      edits.push({ id, field, value });
    }),
  );
  return { edits, skipped };
}
