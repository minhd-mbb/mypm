import * as Popover from '@radix-ui/react-popover';
import { CircleCheck, ScrollText, X } from '../../../shared/ui/icons';
import { useRef, useState, type FormEvent, type ReactElement } from 'react';
import { floatMessage } from '../../../shared/lib/floatMessage';
import { Button } from '../../../shared/ui/Button';
import { Tooltip } from '../../../shared/ui/Tooltip';
import { MAX_NOTE_LENGTH } from '../domain/checkin';
import type { Computed } from '../domain/types';
import { useCheckins } from '../store/checkins';

interface Props {
  node: Computed;
  /** Nút lịch sử: popup đóng rồi mở panel lịch sử của mục. */
  onHistory: (id: string) => void;
  /** Tooltip của nút mở. */
  tooltip: string;
  /** Nút mở popup. */
  children: ReactElement;
}

/**
 * Popup check-in nhỏ gắn vào nút ở ô cột: ô ghi chú một dòng, nút check-in, nút lịch sử, nút đóng.
 * Ghi chú chỉ được lưu khi check-in; đóng popup thì bỏ chữ chưa gửi.
 */
export function CheckInPopup({ node, onHistory, tooltip, children }: Props) {
  const [open, setOpen] = useState(false);
  const [note, setNote] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const checkIn = useCheckins((s) => s.checkIn);
  /** Popup còn mở khi lệnh gửi trả lời; đã đóng thì lỗi phải báo ở chỗ khác. */
  const stillOpen = useRef(false);

  const change = (next: boolean) => {
    stillOpen.current = next;
    setOpen(next);
    if (!next) {
      setNote('');
      setError(null);
    }
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (sending) return;
    setSending(true);
    setError(null);
    const result = await checkIn(node.id, note.trim());
    setSending(false);
    if (!result.ok) {
      if (stillOpen.current) setError(result.error);
      else floatMessage.show({ content: `Chưa check-in được “${node.name}”: ${result.error}`, highlight: 'error', timeout: 5 });
      return;
    }
    floatMessage.show({ content: `Đã check-in “${node.name}”`, highlight: 'success', timeout: 5 });
    change(false);
  };

  return (
    <Popover.Root open={open} onOpenChange={change}>
      <Tooltip content={tooltip}>
        <Popover.Trigger asChild>{children}</Popover.Trigger>
      </Tooltip>
      <Popover.Portal>
        <Popover.Content
          aria-label={`Check-in ${node.name}`}
          sideOffset={4}
          collisionPadding={8}
          onOpenAutoFocus={(event) => {
            event.preventDefault();
            input.current?.focus();
          }}
          className="z-[70] w-80 max-w-[calc(100vw-1rem)] rounded-xl border border-line bg-surface p-2 text-ink shadow-2xl"
        >
          <form onSubmit={(event) => void submit(event)} className="flex items-center gap-1">
            <input
              ref={input}
              type="text"
              aria-label="Ghi chú check-in"
              placeholder="Ghi chú…"
              maxLength={MAX_NOTE_LENGTH}
              readOnly={sending}
              value={note}
              onChange={(event) => setNote(event.target.value)}
              className="field min-w-0 flex-1"
            />
            <Tooltip content="Check-in">
              <Button type="submit" variant="icon" size="sm" aria-label="Check-in" disabled={sending} loading={sending}>
                <CircleCheck className="size-5" aria-hidden />
              </Button>
            </Tooltip>
            <Tooltip content="Xem lịch sử check-in">
              <Button
                type="button"
                variant="icon"
                size="sm"
                aria-label="Xem lịch sử check-in"
                onClick={() => {
                  change(false);
                  onHistory(node.id);
                }}
              >
                <ScrollText className="size-5" aria-hidden />
              </Button>
            </Tooltip>
            <Tooltip content="Đóng">
              <Button type="button" variant="icon" size="sm" aria-label="Đóng" onClick={() => change(false)}>
                <X className="size-5" aria-hidden />
              </Button>
            </Tooltip>
          </form>
          {error && (
            <p role="alert" className="mt-1 px-1 text-xs text-danger dark:text-red-300">
              {error}
            </p>
          )}
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
