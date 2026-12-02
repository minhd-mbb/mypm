import { useId } from 'react';

export interface SegmentedControlProps<T extends string> {
  /** Tên của nhóm cho trình đọc màn hình. */
  label: string;
  value: T;
  options: { value: T; label: string }[];
  onChange: (value: T) => void;
}

/** Chọn một trong vài chế độ. Dùng radio thật nên bàn phím (mũi tên) hoạt động sẵn. */
export function SegmentedControl<T extends string>({ label, value, options, onChange }: SegmentedControlProps<T>) {
  const name = useId();
  return (
    <fieldset className="inline-flex rounded-lg bg-hover p-1">
      <legend className="sr-only">{label}</legend>
      {options.map((option) => (
        <label
          key={option.value}
          className={`flex cursor-pointer items-center rounded-md px-3 py-1 text-sm has-focus-visible:ring-2 has-focus-visible:ring-offset-1 has-focus-visible:ring-focus has-focus-visible:ring-offset-surface pointer-coarse:min-h-11 ${
            option.value === value ? 'bg-surface font-semibold text-ink shadow-sm' : 'text-secondary'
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
