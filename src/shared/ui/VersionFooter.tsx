import version from '../../../version.json';

/** Dòng phiên bản ở đáy ứng dụng, đọc từ version.json lúc build. */
export function VersionFooter() {
  return (
    <footer className="shrink-0 border-t border-slate-200 bg-white px-3 pb-[env(safe-area-inset-bottom)] text-right text-[11px] leading-5 text-slate-500 tabular-nums dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
      MyPM · Build {version.build}
    </footer>
  );
}
