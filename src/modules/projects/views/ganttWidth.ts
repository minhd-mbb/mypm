/** Độ rộng cột tên của Gantt trên màn hình từ 768px, nhớ trên trình duyệt. */
import { createStoredWidth } from '../../../shared/lib/storedWidth';

export const NAME_MIN = 160;
export const NAME_MAX = 560;
export const NAME_DEFAULT = 320;
/** Bước đổi bằng phím mũi tên. */
export const NAME_STEP = 16;

export const useGanttNameWidth = createStoredWidth('mypm-gantt-name-width', {
  min: NAME_MIN,
  max: NAME_MAX,
  initial: NAME_DEFAULT,
});

/**
 * Bề rộng vừa đủ cho ô tên dài nhất trong `root`, tối đa nửa khung. Không đo được (chưa dựng layout) thì dùng mặc định.
 */
export function fitNameWidth(root: HTMLElement): number {
  let widest = 0;
  for (const cell of root.querySelectorAll<HTMLElement>('[data-name-cell]')) {
    const style = getComputedStyle(cell);
    let width = (parseFloat(style.paddingLeft) || 0) + (parseFloat(style.paddingRight) || 0);
    // `scrollWidth`: độ dài thật của tên đang bị cắt. Phần tử nổi (tay nắm) không chiếm chỗ.
    for (const child of cell.children as Iterable<HTMLElement>) {
      if (getComputedStyle(child).position !== 'absolute') width += Math.max(child.scrollWidth, child.offsetWidth) + 4;
    }
    widest = Math.max(widest, width);
  }
  if (!root.clientWidth || widest < 60) return NAME_DEFAULT;
  return Math.round(Math.min(Math.max(widest + 2, NAME_MIN), NAME_MAX, Math.max(NAME_MIN, root.clientWidth / 2)));
}
