import { useEffect, useRef, useState, type InputHTMLAttributes } from 'react';

/** Phím làm đổi giá trị đang gõ; phím di chuyển giữa các phần của ô thì không. */
const EDIT_KEY = /^(\d|ArrowUp|ArrowDown|Backspace|Delete)$/;

/**
 * Ô nhập ngày giữ bản nháp riêng: giá trị tạm khi đang gõ (chưa hợp lệ) không bị ghi đè, chỉ giá trị
 * hợp lệ mới được lưu. Chọn trong lịch thì lưu ngay; gõ bàn phím thì lưu khi nhấn Enter hoặc rời ô,
 * vì giá trị gõ dở (ngày `02` trước khi thành `25`) cũng là ngày hợp lệ. Bấm vào ô là mở lịch.
 */
export function DateInput({
  value,
  min = '2000-01-01',
  allowEmpty = false,
  onCommit,
  onClick,
  onKeyDown,
  ...rest
}: Omit<InputHTMLAttributes<HTMLInputElement>, 'value' | 'min' | 'onChange'> & {
  value: string;
  min?: string;
  /** Ô rỗng là giá trị hợp lệ (`onCommit('')`), dùng cho ngày không bắt buộc. */
  allowEmpty?: boolean;
  onCommit: (value: string) => void;
}) {
  const [draft, setDraft] = useState(value);
  useEffect(() => setDraft(value), [value]);
  /** Đã gõ phím và chưa áp dụng. */
  const typing = useRef(false);

  // Chuỗi YYYY-MM-DD so sánh trực tiếp được; năm đang gõ dở (0002…) cũng bị loại.
  const valid = (next: string) => (allowEmpty && next === '') || (next >= min && next >= '2000-01-01');
  const flush = () => {
    if (!typing.current) return;
    typing.current = false;
    if (valid(draft) && draft !== value) onCommit(draft);
  };

  return (
    <input
      {...rest}
      type="date"
      value={draft}
      min={min}
      onClick={(e) => {
        onClick?.(e);
        flush();
        const input = e.currentTarget;
        if (input.disabled || input.readOnly) return;
        try {
          input.showPicker?.();
        } catch {
          // Trình duyệt từ chối mở lịch: vẫn gõ được và còn nút lịch có sẵn.
        }
      }}
      onKeyDown={(e) => {
        onKeyDown?.(e);
        if (e.key === 'Enter') flush();
        else if (e.key === 'Escape') {
          typing.current = false;
          setDraft(value);
        } else if (EDIT_KEY.test(e.key)) typing.current = true;
      }}
      onChange={(e) => {
        const next = e.target.value;
        setDraft(next);
        if (!typing.current && valid(next)) onCommit(next);
      }}
      onBlur={() => {
        flush();
        setDraft(value);
      }}
    />
  );
}
