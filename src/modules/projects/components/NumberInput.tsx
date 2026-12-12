import { useEffect, useState, type InputHTMLAttributes } from 'react';

/**
 * Ô nhập số nguyên trong khoảng `min`–`max`. Chỉ áp dụng khi rời ô hoặc nhấn Enter, vì giá trị đang gõ
 * dở sẽ đổi dữ liệu ngoài ý muốn. Ô trống hoặc giá trị ngoài khoảng bị bỏ; Esc bỏ chữ đang gõ.
 */
export function NumberInput({
  value,
  min,
  max,
  onCommit,
  ...rest
}: Omit<InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange' | 'min' | 'max'> & {
  /** `null`: chưa có giá trị, ô để trống. */
  value: number | null;
  min: number;
  max: number;
  onCommit: (value: number) => void;
}) {
  const text = value === null ? '' : String(value);
  const [draft, setDraft] = useState(text);
  useEffect(() => setDraft(text), [text]);

  const apply = () => {
    const next = Number(draft);
    const valid = draft.trim() !== '' && Number.isInteger(next) && next >= min && next <= max;
    if (valid && next !== value) onCommit(next);
    else setDraft(text);
  };

  return (
    <input
      {...rest}
      type="number"
      inputMode="numeric"
      min={min}
      max={max}
      step={1}
      value={draft}
      onChange={(e) => setDraft(e.target.value)}
      onBlur={apply}
      onKeyDown={(e) => {
        if (e.key === 'Enter') apply();
        else if (e.key === 'Escape') setDraft(text);
      }}
      // Lăn chuột trên ô đang focus sẽ đổi số: rời ô để chỉ còn cuộn trang.
      onWheel={(e) => e.currentTarget.blur()}
    />
  );
}
