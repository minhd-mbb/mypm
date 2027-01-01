/** Dấu Today của người đang đăng nhập. Lưu ngay, không qua hàng chờ tự lưu và không nằm trong Hoàn tác. */
import { create } from 'zustand';
import { floatMessage } from '../../../shared/lib/floatMessage';
import { Rejected } from '../sync/api';
import { fetchToday, saveToday, saveTodayOrder } from '../sync/todayApi';

interface TodayState {
  ids: readonly string[];
  load: () => Promise<void>;
  toggle: (id: string, on: boolean) => Promise<void>;
  /** Xếp lại thứ tự ưu tiên; dấu không có trong danh sách giữ ở cuối. */
  reorder: (ids: readonly string[]) => Promise<void>;
}

const FAILED = 'Không lưu được dấu Hôm nay. Kiểm tra kết nối rồi thử lại.';

const withMark = (ids: readonly string[], id: string, on: boolean): readonly string[] =>
  on ? (ids.includes(id) ? ids : [...ids, id]) : ids.filter((other) => other !== id);

/** Server từ chối thì hiện đúng lời của server. */
const report = (error: unknown, fallback: string) =>
  floatMessage.show({ content: error instanceof Rejected ? error.message : fallback, highlight: 'error', timeout: 5 });

/** Số lần bật tắt, để bản đọc cũ không đè dấu vừa đổi. */
let changes = 0;

export const useToday = create<TodayState>((set, get) => ({
  ids: [],
  load: async () => {
    const before = changes;
    try {
      const ids = await fetchToday();
      if (changes === before) set({ ids });
    } catch (error) {
      console.warn('Không tải được dấu Hôm nay.', error);
    }
  },
  reorder: async (ids) => {
    changes++;
    const before = get().ids;
    set({ ids: [...ids, ...before.filter((id) => !ids.includes(id))] });
    try {
      await saveTodayOrder(ids);
    } catch (error) {
      console.warn('Không lưu được thứ tự Hôm nay.', error);
      set({ ids: before });
      report(error, 'Không lưu được thứ tự Hôm nay. Kiểm tra kết nối rồi thử lại.');
    }
  },
  toggle: async (id, on) => {
    changes++;
    set({ ids: withMark(get().ids, id, on) });
    try {
      await saveToday(id, on);
    } catch (error) {
      console.warn('Không lưu được dấu Hôm nay.', error);
      set({ ids: withMark(get().ids, id, !on) });
      report(error, FAILED);
    }
  },
}));
