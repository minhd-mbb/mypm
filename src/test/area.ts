/** Giả bề rộng đo được của mọi phần tử, vì jsdom không dàn trang. Dọn bằng `vi.restoreAllMocks()`. */
import { vi } from 'vitest';

export const setAreaWidth = (width: number) => vi.spyOn(Element.prototype, 'clientWidth', 'get').mockReturnValue(width);
