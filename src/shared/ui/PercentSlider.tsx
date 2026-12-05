import * as Popover from '@radix-ui/react-popover';
import { useState, type KeyboardEvent } from 'react';

const STEP = 10;
const STOPS = Array.from({ length: 100 / STEP + 1 }, (_, i) => i * STEP);
/** Nửa bề rộng núm trượt của trình duyệt: tâm núm không ra tới sát mép thanh. */
const THUMB_HALF = 8;

const clamp = (value: number) => Math.min(100, Math.max(0, value));
const snap = (value: number) => clamp(Math.round(value / STEP) * STEP);

/** Giá trị sau một phím; `null` nếu phím không đổi giá trị. */
function afterKey(key: string, value: number): number | null {
  if (key === 'ArrowRight' || key === 'ArrowUp') return clamp(Math.floor(value / STEP) * STEP + STEP);
  if (key === 'ArrowLeft' || key === 'ArrowDown') return clamp(Math.ceil(value / STEP) * STEP - STEP);
  if (key === 'Home') return 0;
  return key === 'End' ? 100 : null;
}

export interface PercentSliderProps {
  /** Số nguyên 0–100; giá trị lẻ vẫn hiện đúng cho tới khi người dùng chọn. */
  value: number;
  /** Tên cho trình đọc màn hình, ví dụ `% hoàn thành của …`. */
  label: string;
  onCommit: (value: number) => void;
  /** Chỉ xem: không mở được thanh trượt. */
  disabled?: boolean;
}

/**
 * Giá trị % bấm vào là mở thanh trượt có chốt cách nhau 10. Chọn chốt, thả chuột hoặc Enter thì lưu;
 * Esc hay bấm ra ngoài thì bỏ.
 */
export function PercentSlider({ value, label, onCommit, disabled }: PercentSliderProps) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState(value);

  const toggle = (next: boolean) => {
    if (next) setDraft(value);
    setOpen(next);
  };
  const commit = (next: number) => {
    setOpen(false);
    if (next !== value) onCommit(next);
  };
  const onKeyDown = (event: KeyboardEvent) => {
    const next = afterKey(event.key, draft);
    if (next === null && event.key !== 'Enter') return;
    // Trình duyệt tự đổi theo bước 1; ở đây mỗi phím đi tới chốt kế tiếp.
    event.preventDefault();
    if (next === null) commit(draft);
    else setDraft(next);
  };

  return (
    <Popover.Root open={open} onOpenChange={toggle}>
      <Popover.Trigger
        aria-label={label}
        disabled={disabled}
        className="min-h-8 w-full cursor-pointer rounded-md border border-line-strong bg-surface px-1 text-right tabular-nums hover:border-primary focus-visible:ring-2 focus-visible:ring-offset-1 focus-visible:ring-focus focus-visible:ring-offset-surface focus-visible:outline-none data-[state=open]:border-primary disabled:cursor-default disabled:opacity-60 disabled:hover:border-line-strong pointer-coarse:min-h-11"
      >
        {value}%
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          aria-label={label}
          sideOffset={4}
          collisionPadding={8}
          className="z-[70] w-88 max-w-[calc(100vw-1rem)] rounded-xl border border-line bg-surface p-3 text-ink shadow-2xl"
        >
          <div className="flex items-center justify-between text-xs font-medium text-secondary">
            <span aria-hidden>% hoàn thành</span>
            <output className="text-sm font-semibold text-ink tabular-nums">{draft}%</output>
          </div>
          <input
            type="range"
            min={0}
            max={100}
            aria-label={label}
            className="mt-2 w-full cursor-pointer accent-primary pointer-coarse:h-11"
            value={draft}
            onChange={(e) => setDraft(snap(Number(e.target.value)))}
            // Thả chuột sau khi bấm hoặc kéo: chỉ lưu khi giá trị đã đổi.
            onPointerUp={() => {
              if (draft !== value) commit(draft);
            }}
            onKeyDown={onKeyDown}
          />
          <div className="relative h-7 pointer-coarse:h-11">
            {STOPS.map((stop) => (
              <button
                key={stop}
                type="button"
                aria-label={`${stop}%`}
                aria-pressed={stop === draft}
                className="absolute top-0 flex h-full w-7 -translate-x-1/2 cursor-pointer flex-col items-center rounded text-[11px] text-secondary tabular-nums hover:bg-hover hover:text-ink focus-visible:ring-2 focus-visible:ring-offset-1 focus-visible:ring-focus focus-visible:ring-offset-surface focus-visible:outline-none aria-pressed:font-semibold aria-pressed:text-ink"
                style={{ left: `calc(${THUMB_HALF}px + (100% - ${2 * THUMB_HALF}px) * ${stop / 100})` }}
                onClick={() => commit(stop)}
              >
                <span aria-hidden className="h-1.5 w-px bg-line-strong" />
                {stop}
              </button>
            ))}
          </div>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
