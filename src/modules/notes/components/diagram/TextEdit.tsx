/** Ô gõ chữ tại chỗ: Enter hoặc rời ô thì ghi, Esc thì bỏ. */
import { useRef, useState, type CSSProperties } from 'react';
import { LIMITS } from '../../domain/diagram';

interface TextEditProps {
  label: string;
  value: string;
  /** Cho xuống dòng bằng Shift+Enter. */
  multiline?: boolean;
  /** `null` khi bỏ. Gọi đúng một lần. */
  onDone: (value: string | null) => void;
  className?: string;
  /** Kiểu chữ (đậm, nghiêng, cỡ…) của đối tượng đang gõ. */
  style?: CSSProperties;
}

export function TextEdit({ label, value, multiline, onDone, className = '', style }: TextEditProps) {
  const [text, setText] = useState(value);
  const done = useRef(false);
  const finish = (next: string | null) => {
    if (done.current) return;
    done.current = true;
    onDone(next);
  };

  return (
    <textarea
      aria-label={label}
      autoFocus
      rows={multiline ? 3 : 1}
      maxLength={LIMITS.text}
      value={text}
      style={style}
      className={`nodrag nopan pointer-events-auto resize-none rounded border border-focus bg-surface px-1 text-center text-sm text-ink outline-none ${className}`}
      onFocus={(event) => event.target.select()}
      onChange={(event) => setText(event.target.value)}
      onBlur={() => finish(text)}
      onKeyDown={(event) => {
        if (event.nativeEvent.isComposing) return;
        if (event.key === 'Escape') {
          event.preventDefault();
          event.stopPropagation();
          finish(null);
        } else if (event.key === 'Enter' && !(multiline && event.shiftKey)) {
          event.preventDefault();
          finish(text);
        }
      }}
    />
  );
}
