import { Menu } from 'lucide-react';
import { useContext, useState, type ReactNode } from 'react';
import { nextTheme, themeOf, useTheme } from '../theme';
import { Button } from '../ui/Button';
import { Drawer } from '../ui/Drawer';
import { THEME_ICONS } from '../ui/themeIcons';
import { Tooltip } from '../ui/Tooltip';
import { ShellContext } from './ShellContext';
import { SidebarHandle } from './SidebarHandle';
import { SIDEBAR_MAX, useSidebarWidth } from './sidebarWidth';

export interface ModuleFrameProps {
  /** Tên module, hiển thị đầu sidebar. */
  title: string;
  /** Nội dung sidebar; gọi `onNavigate` sau khi chọn để đóng menu trượt. */
  sidebar?: (onNavigate: () => void) => ReactNode;
  /** Cho kéo mép phải để thu nhỏ thanh bên trên màn hình rộng. */
  sidebarResizable?: boolean;
  /** Phần bên trái header (đường dẫn, tiêu đề). */
  heading: ReactNode;
  /** Phần bên phải header, trước nút đổi theme. */
  actions?: ReactNode;
  /** Thanh điều hướng dưới trên điện thoại. */
  bottomNav?: ReactNode;
  children: ReactNode;
}

/** Khung chung của mọi module: sidebar, header, nội dung, thanh dưới. */
export function ModuleFrame({
  title,
  sidebar,
  sidebarResizable = false,
  heading,
  actions,
  bottomNav,
  children,
}: ModuleFrameProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const { renderModuleMenu } = useContext(ShellContext);
  const theme = useTheme((s) => s.theme);
  const setTheme = useTheme((s) => s.setTheme);
  const next = themeOf(nextTheme(theme));
  const NextIcon = THEME_ICONS[next.id];
  const switchLabel = `Chuyển sang giao diện ${next.label}`;
  const close = () => setMenuOpen(false);
  const chosenWidth = useSidebarWidth((s) => s.width);
  const sidebarWidth = sidebarResizable ? chosenWidth : SIDEBAR_MAX;
  const heading2 = <div className="flex h-14 shrink-0 items-center border-b border-line px-4 font-semibold">{title}</div>;

  return (
    <div className="flex min-w-0 flex-1">
      {sidebar && (
        <aside
          className="relative hidden shrink-0 flex-col border-r border-line bg-surface lg:flex"
          style={{ width: sidebarWidth }}
        >
          {heading2}
          <div className="min-h-0 flex-1 overflow-y-auto">{sidebar(close)}</div>
          {sidebarResizable && <SidebarHandle />}
        </aside>
      )}
      <Drawer open={menuOpen} onClose={close} side="left" title="Menu">
        {renderModuleMenu(close)}
        {sidebar && (
          <>
            <div className="border-t border-line px-4 pt-3 text-xs font-medium text-secondary">{title}</div>
            <div className="min-h-0 flex-1 overflow-y-auto">{sidebar(close)}</div>
          </>
        )}
      </Drawer>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-14 shrink-0 items-center gap-2 border-b border-line bg-surface px-3">
          <Button variant="icon" size="sm" className="lg:hidden" aria-label="Mở menu" onClick={() => setMenuOpen(true)}>
            <Menu className="size-5" />
          </Button>
          <div className="flex min-w-0 flex-1 items-center">{heading}</div>
          {actions}
          <Tooltip content={switchLabel}>
            <Button variant="icon" size="sm" aria-label={switchLabel} onClick={() => setTheme(next.id)}>
              <NextIcon className="size-5" />
            </Button>
          </Tooltip>
        </header>
        <main className="min-h-0 flex-1">{children}</main>
        {bottomNav}
      </div>
    </div>
  );
}
