import { useId } from 'react';
import { TRACK } from './track';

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
    <fieldset className={TRACK}>
      <legend className="sr-only">{label}</legend>
      {options.map((option) => (
        <label
          key={option.value}
          className={`flex cursor-pointer items-center rounded-md has-focus-visible:ring-2 has-focus-visible:ring-offset-1 has-focus-visible:ring-focus has-focus-visible:ring-offset-surface pointer-coarse:min-h-11 ${
            toolbar ? 'min-h-6.5 px-2.5 text-xs leading-4' : 'px-3 py-1 text-sm'
          } ${option.value === value ? 'bg-surface font-semibold text-ink shadow-sm' : 'text-secondary hover:text-ink'}`}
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
