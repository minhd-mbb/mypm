import { Minus, Pencil, Plus } from 'lucide-react';
import { useRef, useState } from 'react';
import { formatShort } from '../../../shared/lib/dates';
import { MAX_NAME_LENGTH } from '../domain/changes';
import type { Computed } from '../domain/types';
import { isFilledName } from '../domain/validate';
import { useData } from '../store/data';
import { useRights } from '../store/rights';
import { AddButton } from './AddButton';
import { rowTone, StatusIcon, TypeBadge, UrgentFlag } from './common';

export const NODE_W = 240;
export const NODE_H = 64;

export type MindCardData = {
  item: Computed | null;
  open: boolean;
  onToggle: () => void;
  /** Thêm nhanh cấp dưới. */
  onAdd: () => void;
  /** Đang chờ database tạo cấp dưới. */
  busy: boolean;
  /** Node vừa bấm, vừa tạo hoặc vừa tìm. */
  selected: boolean;
  onSelect: () => void;
  /** Mở bảng chi tiết. */
  onDetail: () => void;
  /** Đang được chọn làm cha mới khi kéo. */
  target: boolean;
  /** Số cấp con đang được phép hiện. */
  childCount: number;
  /** Không khớp bộ lọc, hiện làm cấp cha. */
  context: boolean;
  /** Đang lọc: mục khớp hiện rõ. */
  highlight: boolean;
};

/** Tên trên node: bấm vào chữ thì sửa tại chỗ. Enter hoặc rời ô thì lưu, Esc hoặc để trống thì bỏ. */
function NodeTitle({ item, className, onSelect }: { item: Computed; className: string; onSelect: () => void }) {
  const updateText = useData((s) => s.updateText);
  const [draft, setDraft] = useState<string | null>(null);
  /** Đã áp dụng hoặc bỏ: sự kiện rời ô đến sau không làm gì nữa. */
  const closed = useRef(true);
  const { edit } = useRights(item.id);

  const close = (save: boolean) => {
    if (closed.current) return;
    closed.current = true;
    const name = (draft ?? '').trim();
    if (save && isFilledName(name) && name !== item.name) void updateText(item.id, { name });
    setDraft(null);
  };

  if (!edit) {
    return (
      <span title={item.name} className={`min-w-0 flex-1 truncate text-sm font-medium ${className}`}>
        {item.name}
      </span>
    );
  }
  if (draft === null) {
    return (
      <span className="flex min-w-0 flex-1">
        {/* Chỉ rộng bằng chữ: bấm chỗ khác trên node vẫn mở nhánh. */}
        <button
          type="button"
          aria-label={`Sửa tên ${item.name}`}
          title={item.name}
          className={`max-w-full min-w-0 cursor-text truncate rounded text-left text-sm font-medium hover:underline focus-visible:ring-2 focus-visible:ring-offset-1 focus-visible:ring-focus focus-visible:ring-offset-surface focus-visible:outline-none ${className}`}
          onClick={(e) => {
            e.stopPropagation();
            onSelect();
            closed.current = false;
            setDraft(item.name);
          }}
        >
          {item.name}
        </button>
      </span>
    );
  }
  return (
    <input
      aria-label="Tên mục"
      className="field nodrag nopan min-w-0 flex-1 px-1! py-0! text-sm"
      value={draft}
      maxLength={MAX_NAME_LENGTH}
      autoFocus
      onFocus={(e) => e.target.select()}
      onChange={(e) => setDraft(e.target.value)}
      onBlur={() => close(true)}
      onClick={(e) => e.stopPropagation()}
      onKeyDown={(e) => {
        // Phím gõ trong ô không được tới Mindmap.
        e.stopPropagation();
        if (e.key === 'Enter') close(true);
        else if (e.key === 'Escape') {
          e.preventDefault();
          close(false);
        }
      }}
    />
  );
}

/** Nội dung một node của Mindmap; `item` là `null` ở nút gốc MyPM. */
export function MindCard({ data }: { data: MindCardData }) {
  const { item, open, onToggle, onAdd, busy, selected, onSelect, onDetail, target, childCount, context, highlight } = data;
  const tone = item && !context ? rowTone(item, highlight) : { row: '', name: context ? 'text-muted' : '' };
  const border = target
    ? 'border-indigo-500 ring-4 ring-indigo-500/30'
    : selected
      ? 'border-primary ring-2 ring-primary'
      : 'border-slate-300 dark:border-slate-700';
  return (
    <div
      data-card={item?.id}
      data-selected={selected}
      className={`group relative flex flex-col justify-center gap-1 rounded-xl border bg-white px-3 dark:bg-slate-900 ${context ? 'border-dashed text-muted' : tone.row || 'shadow-sm'} ${border}`}
      style={{ width: NODE_W, height: NODE_H }}
    >
      {item ? (
        <>
          <div className="flex items-center gap-1.5">
            <StatusIcon status={item.status} />
            <NodeTitle item={item} className={tone.name} onSelect={onSelect} />
            <UrgentFlag node={item} compact />
          </div>
          <div className="flex items-center gap-1.5 text-[11px] text-slate-500">
            <TypeBadge type={item.type} />
            <span className="tabular-nums">
              {item.start || item.end ? `${formatShort(item.start)} – ${formatShort(item.end)}` : 'Chưa đặt ngày'}
            </span>
          </div>
          <AddButton
            node={item}
            // Space thêm Project phải nhập key nên vẫn mở bảng thêm.
            onAdd={item.type === 'space' ? undefined : onAdd}
            busy={busy}
            className="nodrag nopan absolute -top-3 -right-3 z-10 border border-line-strong bg-surface shadow-sm"
          />
          {childCount > 0 && (
            <button
              type="button"
              aria-label={open ? `Đóng nhánh ${item.name}` : `Mở nhánh ${item.name}`}
              className="nodrag nopan absolute top-1/2 -right-3 z-10 flex h-6 min-w-6 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border border-slate-300 bg-white px-1 text-[11px] font-semibold shadow-sm hover:bg-indigo-50 dark:border-slate-600 dark:bg-slate-800"
              onClick={(e) => {
                e.stopPropagation();
                onToggle();
              }}
            >
              {open ? (
                <Minus className="size-3.5" />
              ) : (
                <>
                  <Plus className="size-3" />
                  {childCount}
                </>
              )}
            </button>
          )}
          {/* Dưới nút đóng mở. Cảm ứng không có hover nên chỉ node đang chọn hiện nút. */}
          <button
            type="button"
            aria-label={`Mở chi tiết ${item.name}`}
            title="Mở chi tiết"
            className={`nodrag nopan absolute -right-2.5 -bottom-0.5 z-10 flex size-5 cursor-pointer items-center justify-center rounded-full border border-line-strong bg-surface text-secondary opacity-0 shadow-sm group-hover:opacity-100 hover:bg-hover hover:text-ink focus-visible:opacity-100 focus-visible:ring-2 focus-visible:ring-offset-1 focus-visible:ring-focus focus-visible:ring-offset-surface focus-visible:outline-none ${
              selected ? 'pointer-coarse:opacity-100' : 'pointer-coarse:pointer-events-none'
            }`}
            onClick={(e) => {
              e.stopPropagation();
              onDetail();
            }}
          >
            <Pencil className="size-3" aria-hidden />
          </button>
        </>
      ) : (
        <span className="text-center font-semibold">MyPM</span>
      )}
    </div>
  );
}
