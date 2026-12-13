import { ArrowDown, ArrowUp, Maximize2, Minimize2 } from 'lucide-react';
import { useEffect, useMemo, useRef, useState, type ClipboardEvent, type KeyboardEvent } from 'react';
import { floatMessage } from '../../../shared/lib/floatMessage';
import { Button } from '../../../shared/ui/Button';
import { FooterNotice } from '../../../shared/ui/FooterNotice';
import { Tooltip } from '../../../shared/ui/Tooltip';
import { PathBar } from '../components/PathBar';
import { useStatusChanger } from '../components/useStatusChange';
import {
  applyEdits,
  canEdit,
  cellValue,
  parseBlock,
  parseCell,
  planPaste,
  SHEET_FIELDS,
  type CellValue,
  type SheetField,
} from '../domain/edits';
import { lockTree } from '../domain/lock';
import { rowNumbers } from '../domain/outline';
import { DEFAULT_WIDTHS, resizeColumns } from '../domain/sheetColumns';
import { nextSort, sortTree, type SortKey } from '../domain/sort';
import { buildTree, subtreeIds } from '../domain/tree';
import { PARENT_STATUSES, STATUS_LABEL, STATUSES, TYPE_LABEL, type Computed, type ItemType, type Status } from '../domain/types';
import { useProjectRoute } from '../routing';
import { useData } from '../store/data';
import { useRightsOf } from '../store/rights';
import { useDraftItems, useSheetDraft } from '../store/sheetDraft';
import { useProjectsUi } from '../store/ui';
import { useLock } from '../store/useLock';

/** Màu nền theo cấp; Subtask không có. */
const ROW_COLOR: Record<ItemType, string> = {
  space: 'bg-violet-200/70 dark:bg-violet-500/30 font-semibold',
  project: 'bg-sky-200/70 dark:bg-sky-500/25 font-semibold',
  epic: 'bg-fuchsia-100 dark:bg-fuchsia-500/20 font-medium',
  task: 'bg-amber-50 dark:bg-amber-500/10',
  subtask: '',
};

const LABEL: Record<SheetField, string> = {
  name: 'Công việc',
  assignee: 'Assignee',
  description: 'Mô tả',
  status: 'Trạng thái',
  urgent: 'Urgent',
  start: 'Bắt đầu',
  end: 'Kết thúc',
  days: 'Số ngày',
  percent: '%',
};

/** Cột sort được, giống Danh sách. */
const SORTABLE: Partial<Record<SheetField, SortKey>> = {
  name: 'name',
  status: 'status',
  start: 'start',
  end: 'end',
  days: 'days',
  percent: 'percent',
};

const INPUT =
  'block min-h-8 w-full min-w-0 bg-transparent px-1 py-1 outline-none focus:bg-surface focus:ring-2 focus:ring-focus focus:ring-inset disabled:text-muted';

interface CellProps {
  field: SheetField;
  label: string;
  value: CellValue;
  disabled: boolean;
  options: readonly Status[];
  depth: number;
  onCommit: (value: CellValue) => void;
}

/**
 * Một ô sửa được. Chữ đang gõ giữ tại ô và vào bản nháp ngay khi đã là giá trị đúng, nên Save bấm được liền.
 * Ngày, số bị xóa trắng thì đợi rời ô mới tính là xóa.
 */
function Cell({ field, label, value, disabled, options, depth, onCommit }: CellProps) {
  const [typed, setTyped] = useState<string | null>(null);
  const original = useRef(value);
  const common = { 'data-field': field, 'aria-label': label, disabled };
  const text = typed ?? String(value);
  const live = field === 'name' || field === 'assignee' || field === 'description';

  const commitTyped = () => {
    if (typed === null) return;
    const parsed = parseCell(field, typed);
    if (parsed !== null) onCommit(parsed);
  };
  /** Ô ngày báo từng nhịp gõ năm (0002, 0020…): chưa phải ngày người dùng muốn. */
  const commitWhileTyping = (raw: string) => {
    if (live) return onCommit(raw);
    const parsed = parseCell(field, raw);
    if (parsed === null || parsed === '') return;
    if ((field === 'start' || field === 'end') && String(parsed) < '1900') return;
    onCommit(parsed);
  };
  const typing = {
    value: text,
    onFocus: () => {
      original.current = value;
    },
    onChange: (e: { target: { value: string } }) => {
      setTyped(e.target.value);
      commitWhileTyping(e.target.value);
    },
    onBlur: () => {
      if (!live) commitTyped();
      setTyped(null);
    },
    onKeyDownCapture: (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        // Đang gõ thì Esc chỉ bỏ chữ, không thoát toàn màn hình.
        if (typed !== null) e.preventDefault();
        onCommit(original.current);
        setTyped(null);
      } else if (e.key === 'Enter' && !live) commitTyped();
    },
  };

  if (field === 'status') {
    return (
      <select {...common} className={INPUT} value={String(value)} onChange={(e) => onCommit(e.target.value)}>
        {STATUSES.filter((s) => s === value || options.includes(s)).map((s) => (
          <option key={s} value={s} className="bg-surface text-ink">
            {STATUS_LABEL[s]}
          </option>
        ))}
      </select>
    );
  }
  if (field === 'urgent') {
    return (
      <input
        {...common}
        type="checkbox"
        className="mx-auto block size-4"
        checked={value === true}
        onChange={(e) => onCommit(e.target.checked)}
      />
    );
  }
  if (field === 'description') {
    return <textarea {...common} {...typing} rows={1} className={`${INPUT} max-h-32 resize-none field-sizing-content`} />;
  }
  return (
    <input
      {...common}
      {...typing}
      type={field === 'start' || field === 'end' ? 'date' : 'text'}
      inputMode={field === 'days' || field === 'percent' ? 'numeric' : undefined}
      className={`${INPUT} ${field === 'days' || field === 'percent' ? 'text-right tabular-nums' : ''}`}
      style={field === 'name' ? { paddingLeft: depth * 12 + 4 } : undefined}
    />
  );
}

/** Mép phải của tiêu đề cột: kéo hoặc dùng mũi tên để đổi rộng, bấm đúp về mặc định. */
function ColumnEdge({ index, label }: { index: number; label: string }) {
  const setWidths = useProjectsUi((s) => s.setSheetWidths);
  const start = useRef<{ x: number; width: number; widths: readonly number[] } | null>(null);
  const current = () => useProjectsUi.getState().sheetWidths ?? DEFAULT_WIDTHS;
  return (
    <span
      role="separator"
      aria-orientation="vertical"
      aria-label={`Đổi rộng cột ${label}`}
      tabIndex={0}
      className="absolute top-0 right-0 h-full w-1.5 cursor-col-resize touch-none select-none hover:bg-primary/50 focus-visible:bg-primary focus-visible:outline-none"
      onPointerDown={(e) => {
        if (e.button !== 0) return;
        e.preventDefault();
        e.currentTarget.setPointerCapture(e.pointerId);
        const width = e.currentTarget.closest('table')!.getBoundingClientRect().width;
        start.current = { x: e.clientX, width, widths: current() };
      }}
      onPointerMove={(e) => {
        const from = start.current;
        if (from?.width) setWidths(resizeColumns(from.widths, index, ((e.clientX - from.x) / from.width) * 100));
      }}
      onPointerUp={() => {
        start.current = null;
      }}
      onPointerCancel={() => {
        start.current = null;
      }}
      onDoubleClick={() => setWidths(null)}
      onKeyDown={(e) => {
        if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
        e.preventDefault();
        setWidths(resizeColumns(current(), index, e.key === 'ArrowLeft' ? -1 : 1));
      }}
    />
  );
}

/** Ô ở dòng `row`, cột `column` (theo `SHEET_FIELDS`), bỏ qua ô bị khóa theo hướng đi. */
function focusCell(table: HTMLElement, row: number, column: number, dRow: number, dColumn: number) {
  const rows = table.querySelectorAll('[data-row]');
  for (let r = row + dRow, c = column + dColumn; r >= 0 && r < rows.length && c >= 0 && c < SHEET_FIELDS.length; r += dRow, c += dColumn) {
    const target = rows[r].querySelector<HTMLInputElement>(`[data-field="${SHEET_FIELDS[c]}"]`);
    if (target && !target.disabled) {
      target.focus();
      target.select?.();
      return;
    }
  }
}

export function SheetView() {
  const { scopeId } = useProjectRoute();
  const { items, unsaved } = useDraftItems();
  const { push, clear, save } = useSheetDraft.getState();
  const lockId = useLock();
  const rights = useRightsOf();
  const { allowedFor, choose, dialog } = useStatusChanger();

  // Cây của bản nháp: số của mục cha tính lại ngay khi sửa cấp dưới.
  const tree = useMemo(() => lockTree(buildTree(items), lockId), [items, lockId]);
  const saved = useData((s) => s.items);
  const sort = useProjectsUi((s) => s.sheetSort);
  const setSort = useProjectsUi((s) => s.setSheetSort);
  const widths = useProjectsUi((s) => s.sheetWidths) ?? DEFAULT_WIDTHS;
  // Thứ tự dòng chỉ tính lại khi đổi sort, phạm vi hoặc dữ liệu đã lưu: đang gõ thì dòng không nhảy chỗ.
  const ids = useMemo(() => {
    const draft = applyEdits(saved, useSheetDraft.getState().edits);
    const sorted = sortTree(lockTree(buildTree(draft), lockId), sort);
    const roots = scopeId && sorted.byId[scopeId] ? [scopeId] : sorted.rootIds;
    return roots.flatMap((id) => subtreeIds(sorted, id));
  }, [saved, sort, scopeId, lockId]);
  const nodes = ids.map((id) => tree.byId[id]);
  const numbers = rowNumbers(nodes);
  const depthOfRoot = nodes[0] ? depthFrom(nodes[0]) : 0;

  function depthFrom(node: Computed): number {
    const parent = node.parentId ? tree.byId[node.parentId] : undefined;
    return parent ? depthFrom(parent) + 1 : 0;
  }

  const [full, setFull] = useState(false);
  useEffect(() => {
    if (!full) return;
    // Hộp thoại, ô đang gõ đã xử lý Esc thì không thoát toàn màn hình.
    const onKey = (e: globalThis.KeyboardEvent) => e.key === 'Escape' && !e.defaultPrevented && setFull(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [full]);
  const fullLabel = full ? 'Thoát toàn màn hình' : 'Toàn màn hình';

  /** Đặt To Do, Cancelled ở mục cha vẫn hỏi xác nhận như mọi view, rồi mới vào bản nháp. */
  const commit = (node: Computed, field: SheetField) => (value: CellValue) => {
    if (field === 'status' && node.childIds.length > 0) {
      choose(node, value as Status, () => push([{ id: node.id, field, value }]));
      return;
    }
    push([{ id: node.id, field, value }]);
  };

  const position = (target: EventTarget) => {
    const el = target as HTMLElement;
    const row = el.closest('[data-row]')?.getAttribute('data-row');
    const field = el.getAttribute('data-field') as SheetField | null;
    return row && field ? { el: el as HTMLInputElement, row: ids.indexOf(row), field } : null;
  };

  const onKeyDown = (e: KeyboardEvent<HTMLTableElement>) => {
    const at = position(e.target);
    if (!at || e.ctrlKey || e.metaKey) return;
    const { el, row, field } = at;
    const column = SHEET_FIELDS.indexOf(field);
    const go = (dRow: number, dColumn: number) => {
      e.preventDefault();
      // Rời ô trước để chữ đang gõ vào bản nháp.
      focusCell(e.currentTarget, row, column, dRow, dColumn);
    };
    // Ô ngày: mũi tên trái, phải đi giữa ngày, tháng, năm.
    const isText = el.type === 'text' || el.type === 'textarea';
    const wholly = isText && el.selectionStart === 0 && el.selectionEnd === el.value.length;
    const caretAt = (edge: number) => isText && el.selectionStart === el.selectionEnd && el.selectionStart === edge;
    const atEdge = (edge: number) => field === 'status' || field === 'urgent' || wholly || caretAt(edge);

    if (e.key === 'Enter') {
      if (field === 'description' && e.altKey) {
        e.preventDefault();
        const { selectionStart, selectionEnd, value } = el;
        commit(nodes[row], field)(`${value.slice(0, selectionStart!)}\n${value.slice(selectionEnd!)}`);
        return;
      }
      go(e.shiftKey ? -1 : 1, 0);
    } else if (e.key === 'ArrowUp') {
      if (field !== 'description' || wholly || !el.value.slice(0, el.selectionStart!).includes('\n')) go(-1, 0);
    } else if (e.key === 'ArrowDown') {
      if (field !== 'description' || wholly || !el.value.slice(el.selectionEnd!).includes('\n')) go(1, 0);
    } else if (e.key === 'ArrowLeft' && atEdge(0)) go(0, -1);
    else if (e.key === 'ArrowRight' && atEdge(el.value.length)) go(0, 1);
  };

  const onPaste = (e: ClipboardEvent<HTMLTableElement>) => {
    const at = position(e.target);
    const text = e.clipboardData.getData('text/plain');
    // Một giá trị thì dán vào ô như thường.
    if (!at || !/[\t\n]/.test(text.replace(/\r?\n$/, ''))) return;
    e.preventDefault();
    at.el.blur();
    const { edits, skipped } = planPaste(items, ids, { row: at.row, field: at.field }, parseBlock(text), (id) => rights(id).edit);
    push(edits);
    floatMessage.show({
      content: `Đã dán ${edits.length} ô${skipped ? `; bỏ qua ${skipped} ô không sửa được hoặc sai giá trị` : ''}`,
      highlight: skipped ? 'warning' : 'success',
      timeout: 5,
    });
  };

  return (
    // Toàn màn hình phủ kín cửa sổ nhưng vẫn dưới hộp thoại, thông báo và tooltip.
    <div data-fullscreen={full} className={`flex flex-col ${full ? 'fixed inset-0 z-45 bg-page' : 'h-full'}`}>
      <div className="flex shrink-0 flex-wrap items-center justify-end gap-2 px-3 py-2">
        <PathBar />
        {/* Thanh trạng thái bị che khi toàn màn hình nên thông báo hiện ở đây. */}
        {full && <FooterNotice />}
        <span role="status" className="text-sm text-secondary">
          {unsaved > 0 ? `${unsaved} ô chưa lưu` : ''}
        </span>
        <Button size="sm" disabled={!unsaved} onClick={clear}>
          Bỏ thay đổi
        </Button>
        <Button size="sm" variant="primary" disabled={!unsaved} onClick={save}>
          Save
        </Button>
        <Tooltip content={fullLabel}>
          <Button variant="icon" size="sm" aria-label={fullLabel} onClick={() => setFull(!full)}>
            {full ? <Minimize2 className="size-4" aria-hidden /> : <Maximize2 className="size-4" aria-hidden />}
          </Button>
        </Tooltip>
      </div>
      {/* Cột theo phần trăm, chữ co theo bề rộng khung (11–14px); hẹp hơn 900px mới cuộn ngang. */}
      <div className="@container min-h-0 flex-1 overflow-auto border-t border-line bg-surface">
        <table
          className="w-full min-w-[900px] table-fixed border-collapse"
          style={{ fontSize: 'clamp(11px, 1.1cqw, 14px)' }}
          onKeyDown={onKeyDown}
          onPaste={onPaste}
        >
          <colgroup>
            {widths.map((width, i) => (
              <col key={i} style={{ width: `${width}%` }} />
            ))}
          </colgroup>
          <thead className="sticky top-0 z-10 bg-hover text-left text-[11px] text-secondary uppercase">
            <tr className="[&>th]:border [&>th]:border-line [&>th]:px-1 [&>th]:py-2 [&>th]:wrap-break-word">
              <th className="relative">
                TT
                <ColumnEdge index={0} label="TT" />
              </th>
              <th className="relative">
                Cấp
                <ColumnEdge index={1} label="Cấp" />
              </th>
              {SHEET_FIELDS.map((field, i) => {
                const key = SORTABLE[field];
                const dir = key && sort?.key === key ? sort.dir : undefined;
                const Arrow = dir === 'desc' ? ArrowDown : ArrowUp;
                return (
                  <th key={field} className="relative" aria-sort={dir && (dir === 'asc' ? 'ascending' : 'descending')}>
                    {key ? (
                      <button
                        type="button"
                        className={`inline-flex max-w-full cursor-pointer items-center gap-0.5 font-bold uppercase hover:text-ink focus-visible:ring-2 focus-visible:ring-offset-1 focus-visible:ring-focus focus-visible:ring-offset-surface focus-visible:outline-none ${dir ? 'text-ink' : ''}`}
                        onClick={() => setSort(nextSort(sort, key))}
                      >
                        {LABEL[field]}
                        {dir && <Arrow className="size-3 shrink-0" aria-hidden />}
                      </button>
                    ) : (
                      LABEL[field]
                    )}
                    {i < SHEET_FIELDS.length - 1 && <ColumnEdge index={i + 2} label={LABEL[field]} />}
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {nodes.map((node) => {
              const edit = rights(node.id).edit;
              const options = node.childIds.length > 0 ? PARENT_STATUSES : STATUSES;
              return (
                <tr key={node.id} data-row={node.id} className={`[&>td]:border [&>td]:border-line [&>td]:p-0 ${ROW_COLOR[node.type]}`}>
                  <td className="px-1! text-secondary tabular-nums">{numbers[node.id]}</td>
                  <td data-level className="truncate px-1!">
                    {TYPE_LABEL[node.type]}
                  </td>
                  {SHEET_FIELDS.map((field) => (
                    <td key={field} className={field === 'urgent' ? 'text-center' : ''}>
                      <Cell
                        field={field}
                        label={`${LABEL[field]} của ${node.name}`}
                        value={cellValue(node, field)}
                        disabled={!canEdit(node, field, edit)}
                        options={allowedFor(node).length ? options : []}
                        depth={field === 'name' ? depthFrom(node) - depthOfRoot : 0}
                        onCommit={commit(node, field)}
                      />
                    </td>
                  ))}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {dialog}
    </div>
  );
}
