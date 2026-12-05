import * as Popover from '@radix-ui/react-popover';
import { KeyRound, LogOut } from 'lucide-react';
import { useState } from 'react';
import { useSession } from '../../shared/auth/session';
import { Button } from '../../shared/ui/Button';
import { useAccount } from './accountStore';
import { useLogout } from './useLogout';

const ITEM = 'w-full justify-start!';

/** Avatar và menu tài khoản. `layout` giống `ModuleSwitcher`. */
export function UserMenu({ layout }: { layout: 'rail' | 'list' }) {
  const username = useSession((s) => s.user?.username ?? '');
  const openChange = useAccount((s) => s.openChange);
  const [open, setOpen] = useState(false);
  const { busy, start, dialogs } = useLogout();
  const avatar = (
    <span
      className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-semibold text-inverse"
      aria-hidden
    >
      {([...username][0] ?? '?').toUpperCase()}
    </span>
  );

  const items = (
    <>
      <Button
        variant="ghost"
        className={ITEM}
        iconStart={<KeyRound className="size-5" />}
        onClick={() => {
          setOpen(false);
          openChange();
        }}
      >
        Đổi mật khẩu
      </Button>
      <Button
        variant="ghost"
        className={ITEM}
        iconStart={<LogOut className="size-5" />}
        loading={busy}
        onClick={() => {
          setOpen(false);
          start();
        }}
      >
        Đăng xuất
      </Button>
    </>
  );

  return (
    <>
      {layout === 'rail' ? (
        <Popover.Root open={open} onOpenChange={setOpen}>
          <Popover.Trigger
            aria-label={`Tài khoản ${username}`}
            title={`Tài khoản ${username}`}
            className="flex size-11 items-center justify-center rounded-full focus-visible:ring-2 focus-visible:ring-offset-1 focus-visible:ring-focus focus-visible:ring-offset-surface focus-visible:outline-none"
          >
            {avatar}
          </Popover.Trigger>
          <Popover.Portal>
            <Popover.Content
              side="right"
              align="end"
              sideOffset={8}
              aria-label="Tài khoản"
              className="z-50 w-56 space-y-1 rounded-xl border border-line bg-surface p-2 text-ink shadow-2xl"
            >
              <p className="truncate px-3 py-1 text-sm font-semibold">{username}</p>
              {items}
            </Popover.Content>
          </Popover.Portal>
        </Popover.Root>
      ) : (
        <div className="space-y-1 border-t border-line p-2">
          <p className="flex items-center gap-2 px-2 py-1 text-sm font-semibold">
            {avatar}
            <span className="truncate">{username}</span>
          </p>
          {items}
        </div>
      )}
      {dialogs}
    </>
  );
}
