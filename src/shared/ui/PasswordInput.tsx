import { Eye, EyeOff } from './icons';
import { Tooltip } from './Tooltip';
import { useState, type InputHTMLAttributes } from 'react';

export interface PasswordInputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type' | 'size'> {
  /** Cao 40px (`md`) hoặc 48px, chữ 16px (`lg`). */
  size?: 'md' | 'lg';
}

const SIZE = { md: 'h-10', lg: 'h-12 text-base!' } as const;

/** Ô mật khẩu có nút con mắt nằm trong ô. `className` áp lên ô nhập. */
export function PasswordInput({ size = 'md', className = '', disabled, ...input }: PasswordInputProps) {
  const [shown, setShown] = useState(false);
  const label = shown ? 'Ẩn mật khẩu' : 'Hiện mật khẩu';
  const Icon = shown ? EyeOff : Eye;
  return (
    <span className="relative block">
      <input
        autoCapitalize="none"
        spellCheck={false}
        maxLength={200}
        {...input}
        disabled={disabled}
        type={shown ? 'text' : 'password'}
        className={`field w-full pr-11! ${SIZE[size]} ${className}`}
      />
      <Tooltip content={label}>
        <button
          type="button"
          aria-label={label}
          disabled={disabled}
          onClick={() => setShown(!shown)}
          className="absolute inset-y-0 right-0 flex w-11 items-center justify-center rounded-full text-secondary hover:text-ink focus-visible:ring-2 focus-visible:ring-offset-1 focus-visible:ring-focus focus-visible:ring-offset-surface focus-visible:outline-none disabled:opacity-60"
        >
          <Icon className="size-5" aria-hidden />
        </button>
      </Tooltip>
    </span>
  );
}
