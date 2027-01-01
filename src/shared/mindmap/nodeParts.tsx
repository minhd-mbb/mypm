/** Các phần dùng chung của một node mindmap: tên sửa tại chỗ, nút đóng mở nhánh, nút mở chi tiết, viền. */
import { useEffect, useRef, useState } from 'react';
import { Minus, Pencil, Plus } from '../ui/icons';
import { Tooltip } from '../ui/Tooltip';

/** `idle`: viền khi không được chọn cũng không là đích thả. */
export const nodeBorder = (target: boolean, selected: boolean, idle = 'border-line-strong') =>
  target ? 'border-primary ring-4 ring-primary/30' : selected ? 'border-primary ring-2 ring-primary' : idle;

export interface NodeTitleProps {
  name: string;
  inputLabel: string;
  maxLength: number;
  className?: string;
  readOnly?: boolean;
  /** Node vừa tạo: mở sẵn ô sửa tên. */
  autoEdit: boolean;
  onEdited: () => void;
  onSelect: () => void;
  onRename: (name: string) => void;
}

/** Tên trên node: bấm vào chữ thì sửa tại chỗ. Enter hoặc rời ô thì lưu, Esc hoặc để trống thì bỏ. */
export function NodeTitle({
  name,
  inputLabel,
  maxLength,
  className = '',
  readOnly,
  autoEdit,
  onEdited,
  onSelect,
  onRename,
}: NodeTitleProps) {
  const [draft, setDraft] = useState<string | null>(autoEdit ? name : null);
  /** Đã áp dụng hoặc bỏ: sự kiện rời ô đến sau không làm gì nữa. */
  const closed = useRef(!autoEdit);
  const field = useRef<HTMLInputElement>(null);
  const editing = draft !== null;

  // React Flow ẩn node cho tới khi đo xong nên `focus` lần đầu có thể không ăn: thử lại vài khung hình.
  useEffect(() => {
    if (!editing) return;
    let frame = 0;
    let tries = 0;
    const grab = () => {
      const input = field.current;
      if (!input || document.activeElement === input) return;
      input.focus();
      if (document.activeElement === input) input.select();
      else if (tries++ < 30) frame = requestAnimationFrame(grab);
    };
    grab();
    return () => cancelAnimationFrame(frame);
  }, [editing]);

  const close = (save: boolean) => {
    if (closed.current) return;
    closed.current = true;
    const next = (draft ?? '').trim();
    if (save && next && next !== name) onRename(next);
    setDraft(null);
    onEdited();
  };

  if (readOnly) {
    return (
      <span title={name} className={`min-w-0 flex-1 truncate text-sm font-medium ${className}`}>
        {name}
      </span>
    );
  }
  if (draft === null) {
    return (
      <span className="flex min-w-0 flex-1">
        {/* Chỉ rộng bằng chữ: bấm chỗ khác trên node vẫn mở nhánh. */}
        <button
          type="button"
          aria-label={`Sửa tên ${name}`}
          title={name}
          className={`max-w-full min-w-0 cursor-text truncate rounded text-left text-sm font-medium hover:underline focus-visible:ring-2 focus-visible:ring-offset-1 focus-visible:ring-focus focus-visible:ring-offset-surface focus-visible:outline-none ${className}`}
          onClick={(e) => {
            e.stopPropagation();
            onSelect();
            closed.current = false;
            setDraft(name);
          }}
        >
          {name}
        </button>
      </span>
    );
  }
  return (
    <input
      ref={field}
      aria-label={inputLabel}
      className="field nodrag nopan min-w-0 flex-1 px-1! py-0! text-sm"
      value={draft}
      maxLength={maxLength}
      onFocus={(e) => e.target.select()}
      onChange={(e) => setDraft(e.target.value)}
      onBlur={() => close(true)}
      onClick={(e) => e.stopPropagation()}
      onKeyDown={(e) => {
        // Phím gõ trong ô không được tới Mindmap.
        e.stopPropagation();
        // Bộ gõ đang ghép chữ: Enter là của bộ gõ.
        if (e.nativeEvent.isComposing) return;
        if (e.key === 'Enter') close(true);
        else if (e.key === 'Escape') {
          e.preventDefault();
          close(false);
        }
      }}
    />
  );
}

export function BranchToggle({ name, open, count, onToggle }: { name: string; open: boolean; count: number; onToggle: () => void }) {
  return (
    <button
      type="button"
      aria-label={open ? `Đóng nhánh ${name}` : `Mở nhánh ${name}`}
      className="nodrag nopan absolute top-1/2 -right-3 z-10 flex h-6 min-w-6 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full bg-bar px-1 text-[11px] font-semibold shadow-sm hover:bg-selected"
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
          {count}
        </>
      )}
    </button>
  );
}

/** Dưới nút đóng mở. Cảm ứng không có hover nên chỉ node đang chọn hiện nút. */
export function DetailButton({ name, selected, onDetail }: { name: string; selected: boolean; onDetail: () => void }) {
  return (
    <Tooltip content="Mở chi tiết">
      <button
        type="button"
        aria-label={`Mở chi tiết ${name}`}
        className={`nodrag nopan absolute -right-2.5 -bottom-0.5 z-10 flex size-5 cursor-pointer items-center justify-center rounded-full bg-bar text-secondary opacity-0 shadow-sm group-hover:opacity-100 hover:bg-hover hover:text-ink focus-visible:opacity-100 focus-visible:ring-2 focus-visible:ring-offset-1 focus-visible:ring-focus focus-visible:ring-offset-surface focus-visible:outline-none ${
          selected ? 'pointer-coarse:opacity-100' : 'pointer-coarse:pointer-events-none'
        }`}
        onClick={(e) => {
          e.stopPropagation();
          onDetail();
        }}
      >
        <Pencil className="size-3" aria-hidden />
      </button>
    </Tooltip>
  );
}
