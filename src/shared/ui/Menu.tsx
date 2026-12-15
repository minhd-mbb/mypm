import * as RadixMenu from '@radix-ui/react-dropdown-menu';
import type { ReactElement } from 'react';
import type { AppIcon } from './icons';

export interface MenuItem {
  id: string;
  label: string;
  icon?: AppIcon;
  tone?: 'danger';
  disabled?: boolean;
  onSelect?: () => void;
}

export interface MenuProps {
  /** Tên menu cho trình đọc màn hình. */
  label: string;
  /** Một phần tử nhận được focus (nút). */
  trigger: ReactElement;
  items: MenuItem[];
  align?: 'start' | 'end';
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}

const CONTENT =
  'z-[60] max-h-(--radix-dropdown-menu-content-available-height) max-w-72 min-w-44 overflow-y-auto rounded-xl border border-line bg-surface p-1 text-sm text-ink shadow-xl';
const ITEM =
  'flex cursor-pointer items-center gap-2 rounded-md px-2.5 py-1.5 outline-none select-none data-[disabled]:cursor-default data-[disabled]:opacity-50 data-[highlighted]:bg-hover pointer-coarse:min-h-11';

/** Menu thả xuống, dùng được bằng bàn phím (Radix DropdownMenu). */
export function Menu({ label, trigger, items, align = 'start', open, onOpenChange }: MenuProps) {
  return (
    <RadixMenu.Root open={open} onOpenChange={onOpenChange}>
      <RadixMenu.Trigger asChild>{trigger}</RadixMenu.Trigger>
      <RadixMenu.Portal>
        <RadixMenu.Content
          className={CONTENT}
          align={align}
          sideOffset={4}
          collisionPadding={8}
          aria-label={label}
          // Radix đặt tên menu theo nút mở; dùng `label` thay vào.
          aria-labelledby={undefined}
        >
          {items.map(({ id, label: name, icon: Icon, tone, disabled, onSelect }) => (
            <RadixMenu.Item
              key={id}
              className={`${ITEM} ${tone === 'danger' ? 'text-danger' : ''}`}
              disabled={disabled}
              onSelect={onSelect}
            >
              <span className="min-w-0 flex-1 truncate">{name}</span>
              {Icon && <Icon className="size-4 shrink-0" />}
            </RadixMenu.Item>
          ))}
        </RadixMenu.Content>
      </RadixMenu.Portal>
    </RadixMenu.Root>
  );
}
