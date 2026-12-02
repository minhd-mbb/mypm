import { LoaderCircle } from 'lucide-react';
import type { ButtonHTMLAttributes, ReactNode, Ref } from 'react';

export type ButtonVariant = 'primary' | 'neutral' | 'outline' | 'ghost' | 'danger' | 'icon';
export type ButtonSize = 'sm' | 'md' | 'lg';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  /** Mặc định `outline`; mỗi toolbar hoặc footer chỉ một `primary`. `icon` bắt buộc có `aria-label`. */
  variant?: ButtonVariant;
  size?: ButtonSize;
  iconStart?: ReactNode;
  iconEnd?: ReactNode;
  loading?: boolean;
  ref?: Ref<HTMLButtonElement>;
}

const VARIANT: Record<ButtonVariant, string> = {
  primary: 'border-transparent bg-primary text-inverse hover:bg-primary-hover',
  outline: 'border-line-strong bg-surface text-ink hover:bg-hover',
  ghost: 'border-transparent text-ink hover:bg-hover',
  danger: 'border-transparent bg-danger text-inverse hover:opacity-90',
  neutral: 'border-transparent bg-neutral text-inverse hover:bg-neutral-hover',
  icon: 'border-transparent text-secondary hover:bg-hover hover:text-ink',
};

const SIZE: Record<ButtonSize, { text: string; square: string }> = {
  sm: { text: 'min-h-8 px-2.5', square: 'size-8' },
  md: { text: 'min-h-10 px-3.5', square: 'size-10' },
  lg: { text: 'min-h-12 px-5', square: 'size-12' },
};

export function Button({
  variant = 'outline',
  size = 'md',
  iconStart,
  iconEnd,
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
      className={`inline-flex shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-lg border text-sm font-semibold whitespace-nowrap focus-visible:ring-2 focus-visible:ring-offset-1 focus-visible:ring-focus focus-visible:ring-offset-surface focus-visible:outline-none disabled:cursor-default disabled:opacity-50 pointer-coarse:min-h-11 pointer-coarse:min-w-11 ${VARIANT[variant]} ${shape} ${className}`}
    >
      {loading ? <LoaderCircle className="size-4 animate-spin motion-reduce:animate-none" /> : iconStart}
      {children}
      {iconEnd}
    </button>
  );
}
