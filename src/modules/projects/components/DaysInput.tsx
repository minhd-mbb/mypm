import * as Popover from '@radix-ui/react-popover';
import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { MAX_DURATION } from '../domain/tree';

/** Mức tối đa của thanh trượt; số lớn hơn thì gõ vào ô. */
const SLIDER_MAX = 30;
const MARKS = [0, 10, 20, 30];

/** Số ngày hợp lệ từ chữ trong ô, `null` nếu không dùng được. */
function parse(text: string): number | null {
  const days = Number(text);
  return text.trim() !== '' && Number.isInteger(days) && days >= 1 && days <= MAX_DURATION ? days : null;
}

/**
 * Ô Số ngày: gõ số bất kỳ (lưu khi Enter hoặc rời ô), hoặc kéo thanh trượt 0–30 hiện ra khi bấm vào ô (lưu khi
 * thả chuột hoặc Enter). Esc, hoặc bấm ra ngoài khi đang chỉnh thanh trượt, thì bỏ.
 */
export function DaysInput({
  value,
  label,
  onCommit,
  disabled,
}: {
  /** `null`: chưa đủ ngày để tính, ô để trống. */
  value: number | null;
  /** Tên cho trình đọc màn hình. */
  label: string;
  onCommit: (days: number) => void;
  disabled?: boolean;
}) {
  const shown = value === null ? '' : String(value);
  const [text, setText] = useState(shown);
  useEffect(() => setText(shown), [shown]);
  const [open, setOpen] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  /** Thanh trượt đã được chỉnh mà chưa lưu. */
  const slid = useRef(false);

  const typed = Number(text);
  const knob = Number.isFinite(typed) ? Math.min(SLIDER_MAX, Math.max(0, Math.round(typed))) : 0;

  const save = (days: number | null) => {
    slid.current = false;
    if (days !== null && days !== value) {
      setText(String(days));
      onCommit(days);
    } else setText(shown);
  };
  /** Kéo về 0 thành 1: mỗi mục có ít nhất 1 ngày. */
  const saveSlider = () => {
    if (!slid.current) return;
    setOpen(false);
    save(Math.max(1, knob));
  };
  const close = () => {
    setOpen(false);
    if (slid.current) save(null);
  };
  const onSliderKey = (event: KeyboardEvent) => {
    if (event.key !== 'Enter') return;
    event.preventDefault();
    saveSlider();
  };
  /** Bấm hay chuyển focus về chính ô nhập không phải là ra ngoài. */
  const keepForInput = (event: Event) => {
    if (event.target === input.current) event.preventDefault();
  };

  return (
    <Popover.Root open={open} onOpenChange={(next) => !next && close()}>
      <Popover.Anchor asChild>
        <input
          ref={input}
          type="number"
          disabled={disabled}
          inputMode="numeric"
          min={1}
          max={MAX_DURATION}
          step={1}
          aria-label={label}
          className="field field-quiet field-plain-number w-full text-center"
          value={text}
          onClick={() => setOpen(true)}
          onChange={(e) => {
            slid.current = false;
            setText(e.target.value);
          }}
          onBlur={(e) => {
            // Sang thanh trượt thì chưa áp dụng chữ đang gõ.
            if (panel.current?.contains(e.relatedTarget)) return;
            if (!slid.current) save(parse(text));
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              setOpen(false);
              save(parse(text));
            } else if (e.key === 'Escape') {
              setOpen(false);
              save(null);
            }
          }}
          // Lăn chuột trên ô đang focus sẽ đổi số: rời ô để chỉ còn cuộn trang.
          onWheel={(e) => e.currentTarget.blur()}
        />
      </Popover.Anchor>
      <Popover.Portal>
        <Popover.Content
          ref={panel}
          aria-label={label}
          sideOffset={4}
          collisionPadding={8}
          // Con trỏ ở lại ô nhập để gõ tiếp.
          onOpenAutoFocus={(e) => e.preventDefault()}
          onCloseAutoFocus={(e) => e.preventDefault()}
          onPointerDownOutside={keepForInput}
          onFocusOutside={keepForInput}
          className="z-[70] w-64 max-w-[calc(100vw-1rem)] rounded-xl border border-line bg-surface p-3 text-ink shadow-2xl"
        >
          <input
            type="range"
            min={0}
            max={SLIDER_MAX}
            step={1}
            aria-label={label}
            className="block w-full cursor-pointer accent-primary pointer-coarse:h-11"
            value={knob}
            onChange={(e) => {
              slid.current = true;
              setText(e.target.value);
            }}
            onPointerUp={saveSlider}
            onKeyDown={onSliderKey}
          />
          <div aria-hidden className="mt-1 flex justify-between text-[11px] text-secondary tabular-nums">
            {MARKS.map((mark) => (
              <span key={mark}>{mark}</span>
            ))}
          </div>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
