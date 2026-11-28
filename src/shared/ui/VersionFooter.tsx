import type { ReactNode } from 'react';
import version from '../../../version.json';

/** Thanh trạng thái ở đáy ứng dụng: `status` bên trái; `info` đứng ngay trước số phiên bản bên phải. */
export function VersionFooter({ status, info }: { status?: ReactNode; info?: ReactNode }) {
  return (
    <footer className="flex shrink-0 items-center justify-between gap-3 border-t border-slate-200 bg-white px-3 pb-[env(safe-area-inset-bottom)] text-[11px] leading-5 text-slate-500 tabular-nums dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
      <div className="min-w-0">{status}</div>
      <span className="shrink-0">
        {info}MyPM · Build {version.build}
      </span>
    </footer>
  );
}
