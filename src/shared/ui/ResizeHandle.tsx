import { toCssPx } from '../lib/display';
import { useRef, type CSSProperties, type KeyboardEvent } from 'react';

export interface ResizeHandleProps {
  /** Tên cho trình đọc màn hình, ví dụ `Độ rộng thanh bên`. */
  label: string;
  /** Độ rộng hiện tại (px) của vùng bên trái mép kéo. */
  value: number;
  min: number;
  max: number;
  /** Bước đổi bằng phím mũi tên. */
  step: number;
  /** Giá trị khi bấm đúp. */
  resetValue: number;
  /** Nơi dùng giữ giá trị trong khoảng `min`–`max`. */
  onChange: (value: number) => void;
  /** Thay cho việc về `resetValue` khi bấm đúp. */
  onReset?: () => void;
  /** Đặt vị trí của mép kéo. */
  className?: string;
  style?: CSSProperties;
}

/** Mép phân tách dọc: kéo chuột hoặc dùng phím để đổi độ rộng, bấm đúp để về `resetValue`. */
export function ResizeHandle({
  label,
  value,
  min,
  max,
  step,
  resetValue,
  onChange,
  onReset,
  className = '',
  style,
}: ResizeHandleProps) {
  /** Điểm bắt đầu kéo; `null` khi không kéo. */
  const drag = useRef<{ x: number; width: number } | null>(null);
  const stop = () => {
    drag.current = null;
  };
  const onKeyDown = (event: KeyboardEvent) => {
    const next = { ArrowLeft: value - step, ArrowRight: value + step, Home: min, End: max }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    onChange(next);
  };

  return (
    <div
      role="separator"
      aria-label={label}
      aria-orientation="vertical"
      aria-valuenow={value}
      aria-valuemin={min}
      aria-valuemax={max}
      tabIndex={0}
      className={`w-2 cursor-col-resize touch-none select-none hover:bg-primary/40 focus-visible:bg-primary/60 focus-visible:outline-none active:bg-primary/60 ${className}`}
      style={style}
      onKeyDown={onKeyDown}
      onDoubleClick={() => (onReset ? onReset() : onChange(resetValue))}
      onPointerDown={(e) => {
        if (e.button !== 0) return;
        e.preventDefault();
        // Giữ sự kiện chuột khi con trỏ rời khỏi mép.
        e.currentTarget.setPointerCapture?.(e.pointerId);
        drag.current = { x: e.clientX, width: value };
      }}
      onPointerMove={(e) => {
        if (drag.current) onChange(drag.current.width + toCssPx(e.clientX - drag.current.x));
      }}
      onPointerUp={stop}
      onPointerCancel={stop}
      onLostPointerCapture={stop}
    />
  );
}
