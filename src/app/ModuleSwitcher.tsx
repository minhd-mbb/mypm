import type { MouseEvent } from 'react';
import { NavLink, useMatch, useNavigate } from 'react-router';
import { useSession } from '../shared/auth/session';
import { guardLink } from '../shared/lib/leaveGuard';
import type { ModuleDefinition } from '../shared/module';
import { Tooltip } from '../shared/ui/Tooltip';
import { canAccess, MODULES } from './modules';

interface Props {
  /** `rail`: cột icon hẹp trên máy tính; `list`: danh sách trong menu trượt. */
  layout: 'rail' | 'list';
  onNavigate?: () => void;
}

const state = (active: boolean) => (active ? 'bg-selected text-selected-ink' : 'text-secondary hover:bg-hover hover:text-ink');

/** Mục trên cột icon: chỉ có hình, tên hiện ngay khi trỏ hoặc focus. */
function RailLink({ module: { id, label, icon: Icon, RailItem }, onNavigate }: { module: ModuleDefinition; onNavigate?: () => void }) {
  // Tự tính trạng thái: tooltip ghép `className` dạng chuỗi nên không truyền được hàm cho NavLink.
  const active = useMatch(`/${id}/*`) !== null;
  const navigate = useNavigate();
  const className = `flex size-11 cursor-pointer items-center justify-center rounded-lg focus-visible:ring-2 focus-visible:ring-offset-1 focus-visible:ring-focus focus-visible:ring-offset-surface focus-visible:outline-none ${state(active)}`;
  if (RailItem) return <RailItem className={className} onNavigate={onNavigate} />;
  return (
    <Tooltip content={label} side="right">
      <NavLink
        to={`/${id}`}
        aria-label={label}
        onClick={(event) => {
          guardLink(event, () => void navigate(`/${id}`));
          onNavigate?.();
        }}
        className={className}
      >
        <Icon className="size-5" />
      </NavLink>
    </Tooltip>
  );
}

export function ModuleSwitcher({ layout, onNavigate }: Props) {
  const rail = layout === 'rail';
  const user = useSession((s) => s.user);
  const navigate = useNavigate();
  const select = (to: string) => (event: MouseEvent) => {
    guardLink(event, () => void navigate(to));
    onNavigate?.();
  };
  return (
    <nav aria-label="Module" className={rail ? 'flex flex-col items-center gap-1' : 'flex flex-col gap-1 p-2'}>
      {/* Logo ứng dụng, cùng ảnh với icon trên tab trình duyệt (index.html). */}
      <img src="/apps.png" alt="" className={`size-9 shrink-0 object-contain ${rail ? 'my-2.5' : 'mx-2 my-1'}`} />
      {MODULES.filter((module) => canAccess(module, user)).map((module) => {
        if (rail) return <RailLink key={module.id} module={module} onNavigate={onNavigate} />;
        const { id, label, icon: Icon } = module;
        return (
          <NavLink
            key={id}
            to={`/${id}`}
            onClick={select(`/${id}`)}
            className={({ isActive }) => `flex items-center gap-2 rounded-lg px-3 py-2 text-sm ${state(isActive)}`}
          >
            <Icon className="size-5" />
            {label}
          </NavLink>
        );
      })}
    </nav>
  );
}
