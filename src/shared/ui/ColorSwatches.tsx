import { useId } from 'react';
import { Tooltip } from './Tooltip';

export interface ColorSwatchOption {
  id: string;
  label: string;
  /** Lớp nền của chấm, ví dụ `bg-mind-red`. */
  className: string;
}

export interface ColorSwatchesProps {
  /** Tên của nhóm. */
  label: string;
  value: string | null;
  options: readonly ColorSwatchOption[];
  onChange: (id: string | null) => void;
}

const NONE: ColorSwatchOption = { id: '', label: 'Không màu', className: 'bg-surface border border-line-strong' };

/** Chọn một màu hoặc không màu. Dùng radio thật nên bàn phím (mũi tên) hoạt động sẵn. */
export function ColorSwatches({ label, value, options, onChange }: ColorSwatchesProps) {
  const name = useId();
  return (
    <fieldset className="flex flex-wrap items-center gap-1">
      <legend className="mb-1 text-sm font-medium">{label}</legend>
      {[NONE, ...options].map((option) => (
        // Gắn vào cả nhãn: trỏ vào chấm màu hay focus vào radio ẩn bên trong đều hiện tên màu.
        <Tooltip content={option.label} key={option.id}>
          <label className="flex size-8 cursor-pointer items-center justify-center rounded-full has-checked:ring-2 has-checked:ring-ink has-focus-visible:ring-2 has-focus-visible:ring-offset-1 has-focus-visible:ring-focus has-focus-visible:ring-offset-surface pointer-coarse:size-11">
            <input
              type="radio"
              className="sr-only"
              name={name}
              aria-label={option.label}
              checked={(value ?? '') === option.id}
              onChange={() => onChange(option.id || null)}
            />
            <span aria-hidden className={`size-5 rounded-full ${option.className}`} />
          </label>
        </Tooltip>
      ))}
    </fieldset>
  );
}
