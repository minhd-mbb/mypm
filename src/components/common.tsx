import { ChevronRight } from 'lucide-react';
import { useEffect, useState, type InputHTMLAttributes } from 'react';
import { STATUS_COLOR, STATUS_LABEL, STATUSES, TYPE_LABEL, type ItemType, type Status } from '../domain/types';

const TYPE_STYLE: Record<ItemType, string> = {
  space: 'bg-violet-100 text-violet-800 dark:bg-violet-500/20 dark:text-violet-200',
  project: 'bg-sky-100 text-sky-800 dark:bg-sky-500/20 dark:text-sky-200',
  epic: 'bg-fuchsia-100 text-fuchsia-800 dark:bg-fuchsia-500/20 dark:text-fuchsia-200',
  task: 'bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-200',
  subtask: 'bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-200',
};

export function TypeBadge({ type }: { type: ItemType }) {
  return (
    <span className={`shrink-0 rounded px-1.5 py-0.5 text-[10px] font-semibold uppercase ${TYPE_STYLE[type]}`}>
      {TYPE_LABEL[type]}
    </span>
  );
}

export function StatusDot({ status }: { status: Status }) {
  return (
    <span
      className="inline-block size-2.5 shrink-0 rounded-full"
      style={{ background: STATUS_COLOR[status] }}
      title={STATUS_LABEL[status]}
    />
  );
}

export function StatusSelect({
  value,
  disabled,
  onChange,
}: {
  value: Status;
  disabled?: boolean;
  onChange: (s: Status) => void;
}) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <StatusDot status={value} />
      <select
        className="field"
        aria-label="Trạng thái"
        value={value}
        disabled={disabled}
        title={disabled ? 'Tính từ các mục con' : undefined}
        onChange={(e) => onChange(e.target.value as Status)}
      >
        {STATUSES.map((s) => (
          <option key={s} value={s}>
            {STATUS_LABEL[s]}
          </option>
        ))}
      </select>
    </span>
  );
}

/**
 * Ô nhập ngày giữ bản nháp riêng: giá trị tạm khi đang gõ (chưa hợp lệ) không bị ghi đè,
 * chỉ giá trị hợp lệ mới được lưu.
 */
export function DateInput({
  value,
  min = '2000-01-01',
  onCommit,
  ...rest
}: Omit<InputHTMLAttributes<HTMLInputElement>, 'value' | 'min' | 'onChange'> & {
  value: string;
  min?: string;
  onCommit: (value: string) => void;
}) {
  const [draft, setDraft] = useState(value);
  useEffect(() => setDraft(value), [value]);
  return (
    <input
      {...rest}
      type="date"
      value={draft}
      min={min}
      onChange={(e) => {
        const next = e.target.value;
        setDraft(next);
        // Chuỗi YYYY-MM-DD so sánh trực tiếp được; năm đang gõ dở (0002…) cũng bị loại.
        if (next >= min && next >= '2000-01-01') onCommit(next);
      }}
      onBlur={() => setDraft(value)}
    />
  );
}

export function Toggle({ open, hidden, onClick }: { open: boolean; hidden?: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      aria-label={open ? 'Đóng nhánh' : 'Mở nhánh'}
      aria-expanded={open}
      className={`inline-flex size-6 shrink-0 cursor-pointer items-center justify-center rounded hover:bg-slate-200 dark:hover:bg-slate-700 ${hidden ? 'invisible' : ''}`}
      onClick={(e) => {
        e.stopPropagation();
        onClick();
      }}
    >
      <ChevronRight className={`size-4 transition-transform ${open ? 'rotate-90' : ''}`} />
    </button>
  );
}

export function StatusLegend() {
  return (
    <div className="flex items-center gap-3 text-xs text-slate-500 dark:text-slate-400">
      {STATUSES.map((s) => (
        <span key={s} className="inline-flex items-center gap-1">
          <StatusDot status={s} />
          {STATUS_LABEL[s]}
        </span>
      ))}
    </div>
  );
}
