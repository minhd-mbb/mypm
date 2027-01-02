import { Menu, PanelLeftClose, PanelLeftOpen } from '../ui/icons';
import { useContext, useRef, useState, type ReactNode } from 'react';
import { useElementWidth } from '../lib/elementWidth';
import { nextTheme, themeOf, useTheme } from '../theme';
import { Button } from '../ui/Button';
import { Drawer } from '../ui/Drawer';
import { THEME_ICONS } from '../ui/themeIcons';
import { Tooltip } from '../ui/Tooltip';
import { DOCK_MIN, DOCK_WIDE, DockContext } from './dock';
import { ShellContext } from './ShellContext';
import { SidebarHandle } from './SidebarHandle';
import { SIDEBAR_MAX, SIDEBAR_SIZE, useSidebarCollapsed, type SidebarSize } from './sidebarWidth';

/** Đích của liên kết "Bỏ qua tới nội dung". */
export const MAIN_ID = 'noi-dung';

export interface ModuleFrameProps {
  /** Tên module, hiển thị đầu sidebar. */
  title: string;
  /** Nội dung sidebar; gọi `onNavigate` sau khi chọn để đóng menu trượt. */
  sidebar?: (onNavigate: () => void) => ReactNode;
  /** Cho kéo mép phải để thu nhỏ, hoặc ẩn hẳn thanh bên trên màn hình rộng. */
  sidebarResizable?: boolean;
  /** Khoảng độ rộng riêng của module (khi co giãn được); bỏ trống thì dùng chung với các module khác. */
  sidebarSize?: SidebarSize;
  /** Phần bên trái header (đường dẫn, tiêu đề). */
  heading: ReactNode;
  /** Hàng tab của module: cùng hàng tiêu đề, hẹp hơn 900px thì xuống dòng riêng. */
  tabs?: ReactNode;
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
  sidebarSize = SIDEBAR_SIZE,
  heading,
  tabs,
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
  const chosenWidth = sidebarSize.useWidth((s) => s.width);
  const sidebarWidth = sidebarResizable ? chosenWidth : SIDEBAR_MAX;
  const stored = useSidebarCollapsed((s) => s.collapsed);
  const setCollapsed = useSidebarCollapsed((s) => s.setCollapsed);
  const collapsed = sidebarResizable && stored;
  const column = useRef<HTMLDivElement>(null);
  const area = useElementWidth(column);
  const [slot, setSlot] = useState<HTMLDivElement | null>(null);

  return (
    <div className="flex min-w-0 flex-1 overflow-hidden">
      {sidebar && (
        <aside
          data-collapsed={collapsed}
          // Trượt bằng margin (không phải width) để kéo đổi độ rộng không bị trễ.
          className={`relative hidden shrink-0 flex-col border-r border-line bg-surface transition-[margin,visibility] duration-200 lg:flex ${
            collapsed ? 'invisible' : ''
          }`}
          style={{ width: sidebarWidth, marginLeft: collapsed ? -sidebarWidth : 0 }}
        >
          <div className="flex h-14 shrink-0 items-center justify-between gap-2 border-b border-line pr-2 pl-4 font-semibold">
            <span className="truncate">{title}</span>
            {sidebarResizable && (
              <Tooltip content="Ẩn cây thư mục">
                <Button variant="icon" size="sm" aria-label="Ẩn cây thư mục" onClick={() => setCollapsed(true)}>
                  <PanelLeftClose className="size-5" aria-hidden />
                </Button>
              </Tooltip>
            )}
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto">{sidebar(close)}</div>
          {sidebarResizable && <SidebarHandle size={sidebarSize} />}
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

      <DockContext.Provider value={area >= DOCK_MIN ? slot : null}>
      <div ref={column} className="flex min-w-0 flex-1 flex-col">
        <header className="@container flex min-h-14 shrink-0 flex-wrap items-center gap-x-2 border-b border-line bg-surface px-3">
          <Button variant="icon" size="sm" className="lg:hidden" aria-label="Mở menu" onClick={() => setMenuOpen(true)}>
            <Menu className="size-5" />
          </Button>
          {sidebar && collapsed && (
            <Tooltip content="Hiện cây thư mục">
              <Button
                variant="icon"
                size="sm"
                className="hidden lg:inline-flex"
                aria-label="Hiện cây thư mục"
                onClick={() => setCollapsed(false)}
              >
                <PanelLeftOpen className="size-5" aria-hidden />
              </Button>
            </Tooltip>
          )}
          <div className="flex h-14 min-w-0 flex-1 items-center">{heading}</div>
          {tabs && <div className="order-last w-full min-w-0 @min-[900px]:order-none @min-[900px]:w-auto">{tabs}</div>}
          {actions}
          <Tooltip content={switchLabel}>
            <Button variant="icon" size="sm" aria-label={switchLabel} onClick={() => setTheme(next.id)}>
              <NextIcon className="size-5" />
            </Button>
          </Tooltip>
        </header>
        <div className="flex min-h-0 flex-1">
          <main id={MAIN_ID} className="min-h-0 min-w-0 flex-1 outline-none">
            {children}
          </main>
          {/* Ô ghim của SidePanel: trống thì không chiếm chỗ; mở chồng thì chỉ hiện khung mới nhất. */}
          <div
            ref={setSlot}
            className={`flex min-h-0 shrink-0 flex-col border-l border-line bg-surface empty:hidden [&>*:not(:last-child)]:hidden ${area >= DOCK_WIDE ? 'w-96' : 'w-80'}`}
          />
        </div>
        {bottomNav}
      </div>
      </DockContext.Provider>
    </div>
  );
}
