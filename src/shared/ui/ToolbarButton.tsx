import type { ButtonHTMLAttributes, ReactNode, Ref } from 'react';

export interface ToolbarButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  /** Icon bên phải chữ; không có chữ thì nút tròn, phải đặt `aria-label`. */
  icon?: ReactNode;
  /** `primary`: hành động chính của thanh (Save). */
  tone?: 'neutral' | 'primary';
  loading?: boolean;
  ref?: Ref<HTMLButtonElement>;
}

const TONE = {
  neutral: 'bg-ink/8 text-ink group-hover:bg-ink/15 group-aria-pressed:bg-primary group-aria-pressed:text-inverse',
  primary: 'bg-primary text-inverse group-hover:bg-primary-hover',
};

/**
 * Nút của thanh công cụ, cùng cỡ và kiểu với chip lọc trạng thái. Bật tắt thì truyền `aria-pressed`: nút đổi nền đậm.
 */
export function ToolbarButton({
  icon,
  tone = 'neutral',
  loading = false,
  disabled,
  className = '',
  children,
  type = 'button',
  ...rest
}: ToolbarButtonProps) {
  return (
    <button
      {...rest}
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={`group inline-flex min-h-7 shrink-0 cursor-pointer items-center justify-center rounded-full focus-visible:ring-2 focus-visible:ring-offset-1 focus-visible:ring-focus focus-visible:ring-offset-surface focus-visible:outline-none disabled:cursor-default disabled:opacity-50 pointer-coarse:min-h-11 pointer-coarse:min-w-11 ${className}`}
    >
      <span
        className={`inline-flex items-center gap-1.5 rounded-full text-[11px] leading-4 font-bold tracking-wide whitespace-nowrap uppercase ${
          icon && !children ? 'size-6 justify-center' : 'px-3 py-1'
        } ${TONE[tone]}`}
      >
        {children}
        {icon}
      </span>
    </button>
  );
}
