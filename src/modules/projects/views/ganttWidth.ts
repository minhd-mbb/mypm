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
