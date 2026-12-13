import { useId } from 'react';

export interface SegmentedControlProps<T extends string> {
  /** Tên của nhóm cho trình đọc màn hình. */
  label: string;
  value: T;
  options: { value: T; label: string }[];
  onChange: (value: T) => void;
  /** `toolbar`: cỡ và kiểu như nút thanh công cụ. */
  variant?: 'field' | 'toolbar';
}

/** Chọn một trong vài chế độ. Dùng radio thật nên bàn phím (mũi tên) hoạt động sẵn. */
export function SegmentedControl<T extends string>({ label, value, options, onChange, variant = 'field' }: SegmentedControlProps<T>) {
  const name = useId();
  const toolbar = variant === 'toolbar';
  return (
    <fieldset className={toolbar ? 'inline-flex gap-1' : 'inline-flex rounded-full bg-hover p-1'}>
      <legend className="sr-only">{label}</legend>
      {options.map((option) => (
        <label
          key={option.value}
          className={`flex cursor-pointer items-center rounded-full has-focus-visible:ring-2 has-focus-visible:ring-offset-1 has-focus-visible:ring-focus has-focus-visible:ring-offset-surface pointer-coarse:min-h-11 ${
            toolbar
              ? `min-h-7 px-3 text-[11px] leading-4 font-bold tracking-wide uppercase ${option.value === value ? 'bg-primary text-inverse' : 'bg-ink/8 text-ink'}`
              : `px-3 py-1 text-sm ${option.value === value ? 'bg-surface font-semibold text-ink shadow-sm' : 'text-secondary'}`
          }`}
        >
          <input
            type="radio"
            className="sr-only"
            name={name}
            value={option.value}
            checked={option.value === value}
            onChange={() => onChange(option.value)}
          />
          {option.label}
        </label>
      ))}
    </fieldset>
  );
}
