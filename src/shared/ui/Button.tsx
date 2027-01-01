import { LoaderCircle } from './icons';
import type { ButtonHTMLAttributes, ReactNode, Ref } from 'react';

export type ButtonVariant = 'primary' | 'outline' | 'ghost' | 'danger' | 'icon';
export type ButtonSize = 'sm' | 'md' | 'lg';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  /** Mặc định `outline`; mỗi toolbar hoặc footer chỉ một `primary`. `icon` bắt buộc có `aria-label`. */
  variant?: ButtonVariant;
  size?: ButtonSize;
  /** Icon nằm bên phải chữ. */
  icon?: ReactNode;
  loading?: boolean;
  ref?: Ref<HTMLButtonElement>;
}

/* Nút nền đặc giữ viền trong suốt để mọi nút cùng chiều cao. Nút đang bật đổi cả viền, không chỉ nền. */
const VARIANT: Record<ButtonVariant, string> = {
  primary: 'border border-transparent bg-primary text-inverse hover:bg-primary-hover',
  outline:
    'border border-line-strong bg-surface text-ink hover:bg-hover aria-pressed:border-primary aria-pressed:bg-selected aria-pressed:text-selected-ink',
  ghost: 'border border-transparent text-ink hover:bg-ink/8',
  danger: 'border border-transparent bg-danger text-inverse hover:opacity-90',
  icon: 'text-secondary hover:bg-ink/8 hover:text-ink',
};

const SIZE: Record<ButtonSize, { text: string; square: string }> = {
  sm: { text: 'min-h-8 px-3 text-xs', square: 'size-8' },
  md: { text: 'min-h-10 px-4 text-sm', square: 'size-10' },
  lg: { text: 'min-h-12 px-5 text-sm', square: 'size-12' },
};

export function Button({
  variant = 'outline',
  size = 'md',
  icon,
  loading = false,
  disabled,
  className = '',
  children,
  type = 'button',
  ...rest
}: ButtonProps) {
  const shape = variant === 'icon' ? SIZE[size].square : SIZE[size].text;
  return (
    <button
      {...rest}
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={`inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 rounded-lg font-semibold whitespace-nowrap focus-visible:ring-2 focus-visible:ring-offset-1 focus-visible:ring-focus focus-visible:ring-offset-surface focus-visible:outline-none disabled:cursor-default disabled:opacity-50 pointer-coarse:min-h-11 pointer-coarse:min-w-11 ${VARIANT[variant]} ${shape} ${className}`}
    >
      {children}
      {loading ? <LoaderCircle className="size-4 animate-spin motion-reduce:animate-none" /> : icon}
    </button>
  );
}
