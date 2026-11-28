import { useEffect, useState, type InputHTMLAttributes } from 'react';
import { MAX_DURATION } from '../domain/tree';

/**
 * Ô nhập số ngày. Chỉ áp dụng khi rời ô hoặc nhấn Enter, vì mỗi giá trị đang gõ dở sẽ co giãn cả
 * nhánh. Giá trị ngoài khoảng cho phép bị bỏ.
 */
export function DurationInput({
  value,
  onCommit,
  ...rest
}: Omit<InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange'> & {
  value: number;
  onCommit: (days: number) => void;
}) {
  const [draft, setDraft] = useState(String(value));
  useEffect(() => setDraft(String(value)), [value]);

  const apply = () => {
    const days = Number(draft);
    if (Number.isInteger(days) && days >= 1 && days <= MAX_DURATION && days !== value) onCommit(days);
    else setDraft(String(value));
  };

  return (
    <input
      {...rest}
      type="number"
      inputMode="numeric"
      min={1}
      max={MAX_DURATION}
      step={1}
      value={draft}
      onChange={(e) => setDraft(e.target.value)}
      onBlur={apply}
      onKeyDown={(e) => {
        if (e.key === 'Enter') apply();
      }}
    />
  );
}
