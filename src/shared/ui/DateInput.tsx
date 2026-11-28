import { useEffect, useState, type InputHTMLAttributes } from 'react';

/**
 * Ô nhập ngày giữ bản nháp riêng: giá trị tạm khi đang gõ (chưa hợp lệ) không bị ghi đè,
 * chỉ giá trị hợp lệ mới được lưu. Bấm vào bất cứ đâu trong ô là mở lịch.
 */
export function DateInput({
  value,
  min = '2000-01-01',
  onCommit,
  onClick,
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
      onClick={(e) => {
        onClick?.(e);
        const input = e.currentTarget;
        if (input.disabled || input.readOnly) return;
        try {
          input.showPicker?.();
        } catch {
          // Trình duyệt từ chối mở lịch: vẫn gõ được và còn nút lịch có sẵn.
        }
      }}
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
