import type { TreeGuide } from '../lib/treeGuides';

/** Bề rộng một cấp của cây. */
const STEP = 18;

export interface TreeGuidesProps extends TreeGuide {
  /** Mục mở được: đang mở hay đóng. Bỏ trống thì không có nút. */
  open?: boolean;
  onToggle?: () => void;
  /** Tên mục, ghép vào tên đọc của nút. */
  label?: string;
  /** Khoảng cách từ mép trái của phần tử chứa (phần tử đó phải `relative`). */
  offset?: number;
}

const DOTTED = 'absolute border-muted/60 border-dotted';
/** Đường dọc và ngang nằm giữa cột của một cấp. */
const x = (level: number) => level * STEP + STEP / 2;

/**
 * Đường kẻ cây thư mục và nút `+`/`−`. Giữ chỗ trong dòng bằng một ô trống, còn đường vẽ trên lớp cao hết dòng
 * để nối liền giữa các dòng.
 */
export function TreeGuides({ depth, rails, last, open, onToggle, label, offset = 0 }: TreeGuidesProps) {
  const width = (depth + 1) * STEP;
  const own = x(depth);
  const toggle = open !== undefined && onToggle;
  return (
    <>
      <span aria-hidden className="shrink-0 self-stretch" style={{ width }} />
      <span className="pointer-events-none absolute inset-y-0" style={{ left: offset, width }}>
        <span aria-hidden>
          {rails.map(
            (more, level) =>
              more && <span key={level} data-line="rail" className={`${DOTTED} inset-y-0 border-l`} style={{ left: x(level) }} />,
          )}
          {depth > 0 && (
            <>
              <span data-line="up" className={`${DOTTED} top-0 h-1/2 border-l`} style={{ left: x(depth - 1) }} />
              {!last && <span data-line="down" className={`${DOTTED} top-1/2 bottom-0 border-l`} style={{ left: x(depth - 1) }} />}
              <span data-line="across" className={`${DOTTED} top-1/2 border-t`} style={{ left: x(depth - 1), width: STEP }} />
              {/* Mục không mở được: đường ngang đi tiếp tới sát tên. */}
              {!toggle && (
                <span data-line="leaf" className={`${DOTTED} top-1/2 border-t`} style={{ left: own, width: STEP / 2 }} />
              )}
            </>
          )}
          {toggle && open && <span data-line="stem" className={`${DOTTED} top-1/2 bottom-0 border-l`} style={{ left: own }} />}
        </span>
        {toggle && (
          <button
            type="button"
            aria-label={`${open ? 'Đóng nhánh' : 'Mở nhánh'}${label ? ` ${label}` : ''}`}
            aria-expanded={open}
            className="pointer-events-auto absolute top-1/2 flex size-5 -translate-x-1/2 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full focus-visible:ring-2 focus-visible:ring-offset-1 focus-visible:ring-focus focus-visible:ring-offset-surface focus-visible:outline-none pointer-coarse:size-9"
            style={{ left: own }}
            onClick={(e) => {
              e.stopPropagation();
              onToggle();
            }}
          >
            {/* Dấu + và − trong ô nhỏ, nền đặc để đường kẻ không xuyên qua. */}
            <span aria-hidden className="relative block size-3 rounded-sm bg-surface ring-1 ring-muted">
              <span className="absolute top-1/2 left-1/2 h-px w-2 -translate-x-1/2 -translate-y-1/2 bg-ink" />
              {!open && <span className="absolute top-1/2 left-1/2 h-2 w-px -translate-x-1/2 -translate-y-1/2 bg-ink" />}
            </span>
          </button>
        )}
      </span>
    </>
  );
}
