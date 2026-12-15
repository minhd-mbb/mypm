import * as RadixMenu from '@radix-ui/react-dropdown-menu';
import type { ReactElement } from 'react';
import { ChevronRight, type AppIcon } from './icons';
import { Tooltip } from './Tooltip';

export interface MenuItem {
  id: string;
  label: string;
  icon?: AppIcon;
  tone?: 'danger';
  disabled?: boolean;
  onSelect?: () => void;
  /** Có thì mục này mở submenu (không tự chọn được: muốn chọn thì thêm một mục trong submenu). */
  children?: MenuItem[];
}

export interface MenuProps {
  /** Tên menu cho trình đọc màn hình. */
  label: string;
  /** Một phần tử nhận được focus (nút). */
  trigger: ReactElement;
  items: MenuItem[];
  /** Nhãn nổi của nút mở menu. */
  tooltip?: string;
  side?: 'right' | 'bottom';
  align?: 'start' | 'end';
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}

const CONTENT =
  'z-[60] max-h-(--radix-dropdown-menu-content-available-height) max-w-72 min-w-44 overflow-y-auto rounded-xl border border-line bg-surface p-1 text-sm text-ink shadow-xl';
const ITEM =
  'flex cursor-pointer items-center gap-2 rounded-md px-2.5 py-1.5 outline-none select-none data-[disabled]:cursor-default data-[disabled]:opacity-50 data-[highlighted]:bg-hover pointer-coarse:min-h-11';

function Row({ item: { label, icon: Icon, children } }: { item: MenuItem }) {
  return (
    <>
      <span className="min-w-0 flex-1 truncate">{label}</span>
      {Icon && <Icon className="size-4 shrink-0" />}
      {children && <ChevronRight className="size-3.5 shrink-0 text-secondary" />}
    </>
  );
}

const render = (items: MenuItem[]) =>
  items.map((item) =>
    item.children ? (
      <RadixMenu.Sub key={item.id}>
        <RadixMenu.SubTrigger className={`${ITEM} data-[state=open]:bg-hover`} disabled={item.disabled}>
          <Row item={item} />
        </RadixMenu.SubTrigger>
        <RadixMenu.Portal>
          <RadixMenu.SubContent className={CONTENT} collisionPadding={8}>
            {render(item.children)}
          </RadixMenu.SubContent>
        </RadixMenu.Portal>
      </RadixMenu.Sub>
    ) : (
      <RadixMenu.Item
        key={item.id}
        className={`${ITEM} ${item.tone === 'danger' ? 'text-danger' : ''}`}
        disabled={item.disabled}
        onSelect={item.onSelect}
      >
        <Row item={item} />
      </RadixMenu.Item>
    ),
  );

/** Menu thả xuống có submenu, dùng được bằng bàn phím (Radix DropdownMenu). */
export function Menu({ label, trigger, items, tooltip, side = 'bottom', align = 'start', open, onOpenChange }: MenuProps) {
  const button = <RadixMenu.Trigger asChild>{trigger}</RadixMenu.Trigger>;
  return (
    <RadixMenu.Root open={open} onOpenChange={onOpenChange}>
      {tooltip ? (
        <Tooltip content={tooltip} side={side}>
          {button}
        </Tooltip>
      ) : (
        button
      )}
      <RadixMenu.Portal>
        <RadixMenu.Content
          className={CONTENT}
          side={side}
          align={align}
          sideOffset={4}
          collisionPadding={8}
          aria-label={label}
          // Radix đặt tên menu theo nút mở; dùng `label` thay vào.
          aria-labelledby={undefined}
        >
          {render(items)}
        </RadixMenu.Content>
      </RadixMenu.Portal>
    </RadixMenu.Root>
  );
}
