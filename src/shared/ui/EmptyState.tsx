import { CircleAlert, Inbox, LoaderCircle } from 'lucide-react';
import type { ReactNode } from 'react';

export interface EmptyStateProps {
  tone?: 'empty' | 'loading' | 'error';
  title: string;
  description?: string;
  /** Việc người dùng có thể làm tiếp, thường là một nút hoặc liên kết. */
  action?: ReactNode;
}

const ICON = { empty: Inbox, loading: LoaderCircle, error: CircleAlert } as const;

export function EmptyState({ tone = 'empty', title, description, action }: EmptyStateProps) {
  const Icon = ICON[tone];
  return (
    <div
      role={tone === 'error' ? 'alert' : 'status'}
      className="flex h-full flex-col items-center justify-center gap-2 p-6 text-center text-ink"
    >
      <Icon className={`size-8 text-muted ${tone === 'loading' ? 'animate-spin motion-reduce:animate-none' : ''}`} />
      <p className="text-base font-semibold">{title}</p>
      {description && <p className="max-w-sm text-sm text-secondary">{description}</p>}
      {action}
    </div>
  );
}
