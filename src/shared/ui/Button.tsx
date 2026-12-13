import { LoaderCircle } from './icons';
import type { ButtonHTMLAttributes, ReactNode, Ref } from 'react';

export type ButtonVariant = 'primary' | 'neutral' | 'outline' | 'ghost' | 'danger' | 'icon';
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

/* Không viền; nền nhạt pha từ màu chữ nên nhìn được trên mọi nền, mọi theme. */
const VARIANT: Record<ButtonVariant, string> = {
  primary: 'bg-primary text-inverse hover:bg-primary-hover',
  outline: 'bg-ink/8 text-ink hover:bg-ink/15',
  ghost: 'text-ink hover:bg-ink/8',
  danger: 'bg-danger text-inverse hover:opacity-90',
  neutral: 'bg-neutral text-inverse hover:bg-neutral-hover',
  icon: 'text-secondary hover:bg-ink/8 hover:text-ink',
};

const SIZE: Record<ButtonSize, { text: string; square: string }> = {
  sm: { text: 'min-h-8 px-3.5 text-xs uppercase', square: 'size-8' },
  md: { text: 'min-h-10 px-5 text-sm uppercase', square: 'size-10' },
  lg: { text: 'min-h-12 px-6 text-sm uppercase', square: 'size-12' },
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
      className={`inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 rounded-full font-bold tracking-wide whitespace-nowrap focus-visible:ring-2 focus-visible:ring-offset-1 focus-visible:ring-focus focus-visible:ring-offset-surface focus-visible:outline-none disabled:cursor-default disabled:opacity-50 pointer-coarse:min-h-11 pointer-coarse:min-w-11 ${VARIANT[variant]} ${shape} ${className}`}
    >
      {children}
      {loading ? <LoaderCircle className="size-4 animate-spin motion-reduce:animate-none" /> : icon}
    </button>
  );
}
