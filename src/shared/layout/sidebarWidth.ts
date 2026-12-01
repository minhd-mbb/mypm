/** Độ rộng thanh bên người dùng đã chọn, nhớ trên trình duyệt. */
import { createStoredWidth } from '../lib/storedWidth';

/** Đủ thấy từ đầu tiên của tên ở cấp sâu nhất trong cây. */
export const SIDEBAR_MIN = 160;
export const SIDEBAR_MAX = 256;
/** Bước đổi bằng phím mũi tên. */
export const SIDEBAR_STEP = 16;

export const useSidebarWidth = createStoredWidth('mypm-sidebar-width', {
  min: SIDEBAR_MIN,
  max: SIDEBAR_MAX,
  initial: SIDEBAR_MAX,
});
