import type { ReactNode } from 'react';
import version from '../../../version.json';

/** Thanh trạng thái ở đáy ứng dụng: nội dung của nơi dùng bên trái, phiên bản bên phải. */
export function VersionFooter({ status }: { status?: ReactNode }) {
  return (
    <footer className="flex shrink-0 items-center justify-between gap-3 border-t border-slate-200 bg-white px-3 pb-[env(safe-area-inset-bottom)] text-[11px] leading-5 text-slate-500 tabular-nums dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
      <div className="min-w-0">{status}</div>
      <span className="shrink-0">MyPM · Build {version.build}</span>
    </footer>
  );
}
