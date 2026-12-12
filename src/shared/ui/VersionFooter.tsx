import type { ReactNode } from 'react';
import version from '../../../version.json';

interface Props {
  /** Đứng ngay trước số phiên bản, bên trái. */
  info?: ReactNode;
  /** Link hoặc nút ngay sau số phiên bản; không bị cắt khi hẹp. */
  action?: ReactNode;
  /** Badge trạng thái đang bật, đứng trước thông báo. */
  badge?: ReactNode;
  /** Thông báo kết quả, ngay bên trái `status`. */
  notice?: ReactNode;
  /** Trạng thái lưu, sát mép phải. */
  status?: ReactNode;
}

/** Thanh trạng thái ở đáy ứng dụng. Màn hình hẹp thì chữ dài bị cắt, không xuống dòng. */
export function VersionFooter({ info, action, badge, notice, status }: Props) {
  return (
    <footer className="flex shrink-0 items-center justify-between gap-3 border-t border-slate-200 bg-white px-3 pb-[env(safe-area-inset-bottom)] text-[11px] leading-5 text-slate-500 tabular-nums dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
      <div className="flex min-w-0 items-center gap-2">
        <span className="min-w-0 truncate">
          {info}MyPM · Build {version.build}
        </span>
        {action && <span className="shrink-0">{action}</span>}
      </div>
      <div className="flex min-w-0 shrink items-center justify-end gap-3">
        {badge}
        {notice}
        {/* Trạng thái lưu không bị thông báo hay số phiên bản ép mất chữ. */}
        <span className="max-w-[60vw] shrink-0 truncate">{status}</span>
      </div>
    </footer>
  );
}
