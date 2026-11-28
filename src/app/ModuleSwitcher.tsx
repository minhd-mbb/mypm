import { NavLink } from 'react-router';
import { canAccess, MODULES } from './modules';

interface Props {
  /** `rail`: cột icon hẹp trên máy tính; `list`: danh sách trong menu trượt. */
  layout: 'rail' | 'list';
  onNavigate?: () => void;
}

export function ModuleSwitcher({ layout, onNavigate }: Props) {
  const rail = layout === 'rail';
  return (
    <nav aria-label="Module" className={rail ? 'flex flex-col items-center gap-1' : 'flex flex-col gap-1 p-2'}>
      <span
        className={`flex size-9 items-center justify-center rounded-lg bg-primary text-sm font-bold text-inverse ${rail ? 'my-2.5' : 'mx-2 my-1'}`}
        aria-hidden
      >
        M
      </span>
      {MODULES.filter(canAccess).map(({ id, label, icon: Icon }) => (
        <NavLink
          key={id}
          to={`/${id}`}
          onClick={onNavigate}
          className={({ isActive }) =>
            `rounded-lg ${
              rail
                ? 'flex w-14 flex-col items-center gap-1 py-2 text-[11px] font-semibold'
                : 'flex items-center gap-2 px-3 py-2 text-sm'
            } ${isActive ? 'bg-selected text-selected-ink' : 'text-secondary hover:bg-hover hover:text-ink'}`
          }
        >
          <Icon className="size-5" />
          {label}
        </NavLink>
      ))}
    </nav>
  );
}
