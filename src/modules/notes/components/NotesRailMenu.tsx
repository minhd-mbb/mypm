/**
 * Icon Notes trên cột trái: bấm vào folder gốc; rê chuột hiện các folder cấp 1. Nằm trong gói chính nên không được
 * kéo trình soạn theo.
 */
import * as RadixPopover from '@radix-ui/react-popover';
import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { Link, NavLink } from 'react-router';
import { Folder, Notebook } from '../../../shared/ui/icons';
import { Tooltip } from '../../../shared/ui/Tooltip';
import { childrenOf } from '../domain/folders';
import { useFolders } from '../store/folders';
import { notesUrl } from '../url';

/** Đủ để chuột đi từ icon sang bảng mà bảng không đóng. */
const CLOSE_DELAY_MS = 150;

export function NotesRailMenu({ className, onNavigate }: { className: string; onNavigate?: () => void }) {
  const folders = useFolders((s) => s.folders);
  const load = useFolders((s) => s.load);
  const top = childrenOf(folders, null);
  const [open, setOpen] = useState(false);
  const shown = open && top.length > 0;
  const icon = useRef<HTMLAnchorElement>(null);
  const list = useRef<HTMLDivElement>(null);
  /** Mở bằng phím thì đưa focus vào bảng, kể cả khi folder tải về sau. */
  const wantFocus = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const keep = () => clearTimeout(timer.current);
  const show = () => {
    keep();
    if (!open) void load();
    setOpen(true);
  };
  const close = () => {
    keep();
    wantFocus.current = false;
    setOpen(false);
  };
  useEffect(() => keep, []);

  // Màn cảm ứng không có rê chuột: chạm là đi thẳng vào Notes.
  const enter = (event: PointerEvent) => event.pointerType !== 'touch' && show();
  const leave = (event: PointerEvent) => {
    if (event.pointerType === 'touch') return;
    keep();
    timer.current = setTimeout(close, CLOSE_DELAY_MS);
  };
  const links = () => Array.from(list.current?.querySelectorAll('a') ?? []);

  const openByKey = (event: KeyboardEvent) => {
    if (event.key !== 'ArrowRight' && event.key !== 'ArrowDown') return;
    event.preventDefault();
    const first = links()[0];
    if (first) return first.focus();
    wantFocus.current = true;
    show();
  };
  const moveByKey = (event: KeyboardEvent) => {
    const all = links();
    const at = all.indexOf(document.activeElement as HTMLAnchorElement);
    const step = event.key === 'ArrowDown' ? 1 : event.key === 'ArrowUp' ? -1 : 0;
    if (step) {
      event.preventDefault();
      all[(at + step + all.length) % all.length]?.focus();
    } else if (event.key === 'ArrowLeft' || event.key === 'Tab') {
      // Tab: về icon rồi để trình duyệt đi tiếp từ đó (bảng nằm ngoài thứ tự trang).
      if (event.key === 'ArrowLeft') event.preventDefault();
      icon.current?.focus();
      close();
    }
  };

  return (
    <RadixPopover.Root open={shown} onOpenChange={(next) => !next && close()}>
      <Tooltip content="Notes" side="right" disabled={shown}>
        <RadixPopover.Anchor asChild>
          <NavLink
            ref={icon}
            to={notesUrl(null)}
            aria-label="Notes"
            className={className}
            onPointerEnter={enter}
            onPointerLeave={leave}
            onKeyDown={openByKey}
            onClick={() => {
              close();
              onNavigate?.();
            }}
          >
            <Notebook className="size-5" />
          </NavLink>
        </RadixPopover.Anchor>
      </Tooltip>
      <RadixPopover.Portal>
        <RadixPopover.Content
          ref={list}
          side="right"
          align="start"
          sideOffset={4}
          collisionPadding={8}
          aria-label="Folder của Notes"
          className="z-[60] flex max-h-(--radix-popover-content-available-height) max-w-72 min-w-44 flex-col overflow-y-auto rounded-xl border border-line bg-surface p-1 text-sm text-ink shadow-xl"
          // Rê chuột không được lấy focus khỏi nơi đang gõ.
          onOpenAutoFocus={(event) => event.preventDefault()}
          onCloseAutoFocus={(event) => event.preventDefault()}
          onEscapeKeyDown={() => {
            if (list.current?.contains(document.activeElement)) icon.current?.focus();
          }}
          onPointerEnter={keep}
          onPointerLeave={leave}
          onKeyDown={moveByKey}
        >
          {top.map((folder, index) => (
            <Link
              key={folder.id}
              ref={(node) => {
                if (index === 0 && node && wantFocus.current) {
                  wantFocus.current = false;
                  node.focus();
                }
              }}
              to={notesUrl(folder.id)}
              className="flex items-center gap-2 rounded-md px-2.5 py-1.5 outline-none hover:bg-hover focus-visible:bg-hover focus-visible:ring-2 focus-visible:ring-offset-1 focus-visible:ring-focus focus-visible:ring-offset-surface pointer-coarse:min-h-11"
              onClick={() => {
                close();
                onNavigate?.();
              }}
            >
              <span className="min-w-0 flex-1 truncate">{folder.name}</span>
              <Folder className="size-4 shrink-0" />
            </Link>
          ))}
        </RadixPopover.Content>
      </RadixPopover.Portal>
    </RadixPopover.Root>
  );
}
