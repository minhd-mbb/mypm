import { useContext, type ButtonHTMLAttributes, type ReactNode, type Ref } from 'react';
import { TrackContext } from './track';

export interface ToolbarButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  /** Icon bên phải chữ; không có chữ thì nút tròn, phải đặt `aria-label`. */
  icon?: ReactNode;
  /** `primary`: hành động chính của thanh (Save). */
  tone?: 'neutral' | 'primary';
  loading?: boolean;
  /** Số đứng sau chữ, cho hàng bộ lọc. */
  count?: ReactNode;
  /** Số cần chú ý: chữ màu nguy hiểm. */
  alert?: boolean;
  ref?: Ref<HTMLButtonElement>;
}

const TONE = {
  neutral:
    'border-line-strong bg-surface text-ink group-hover:bg-hover group-aria-pressed:border-primary group-aria-pressed:bg-selected group-aria-pressed:text-selected-ink',
  primary: 'border-transparent bg-primary text-inverse group-hover:bg-primary-hover',
};
/** Trong rãnh: mục không viền, mục đang chọn nổi lên. */
const IN_TRACK =
  'border-transparent text-secondary group-hover:text-ink group-aria-pressed:bg-surface group-aria-pressed:text-ink group-aria-pressed:shadow-sm';

/**
 * Nút của thanh công cụ, cao 32px. Bật tắt thì truyền `aria-pressed`: nút đổi nền và viền. Đặt trong `ToolbarTrack`
 * thì thành một mục của rãnh chọn.
 */
export function ToolbarButton({
  icon,
  tone = 'neutral',
  loading = false,
  count,
  alert = false,
  disabled,
  className = '',
  children,
  type = 'button',
  ...rest
}: ToolbarButtonProps) {
  const inTrack = useContext(TrackContext);
  const iconOnly = !!icon && !children;
  // Rãnh có viền và lề 6px: mục bên trong thấp hơn để cả rãnh vẫn cao 32px.
  const box = inTrack ? 'min-h-6.5 rounded-md' : 'min-h-8 rounded-lg';
  return (
    <button
      {...rest}
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={`group inline-flex ${box} shrink-0 cursor-pointer items-center justify-center focus-visible:ring-2 focus-visible:ring-offset-1 focus-visible:ring-focus focus-visible:ring-offset-surface focus-visible:outline-none disabled:cursor-default disabled:opacity-50 pointer-coarse:min-h-11 pointer-coarse:min-w-11 ${className}`}
    >
      <span
        className={`inline-flex items-center gap-1.5 border text-xs leading-4 font-semibold whitespace-nowrap ${box} ${
          iconOnly ? `justify-center ${inTrack ? 'w-6.5' : 'w-8'}` : 'px-2.5'
        } ${inTrack && tone === 'neutral' ? IN_TRACK : TONE[tone]}`}
      >
        {children}
        {count !== undefined && (
          <>
            {' '}
            <span data-count className={`tabular-nums ${alert ? 'font-bold text-danger dark:text-red-300' : 'font-normal text-muted'}`}>
              {count}
            </span>
          </>
        )}
        {icon}
      </span>
    </button>
  );
}
