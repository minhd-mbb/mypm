/** Số lần check-in hôm nay của từng mục, và việc gửi check-in. Check-in gọi API ngay, không qua hàng đợi tự lưu. */
import { create } from 'zustand';
import { localDayStartIso, todayIso } from '../../../shared/lib/dates';
import { Rejected } from '../sync/api';
import { fetchTodayCounts, postCheckIn } from '../sync/checkinApi';

export type CheckInResult = { ok: true } | { ok: false; error: string };

const FAILED = 'Chưa lưu được. Thử lại.';
/** Số lần thử tải lại nhiều nhất khi kết quả tải về đã cũ hơn một thay đổi tại chỗ. */
const LOAD_ATTEMPTS = 2;

const isToday = (at: string) => Date.parse(at) >= Date.parse(localDayStartIso(todayIso()));

/** Mỗi mục chỉ một lần gửi tại một lúc: bấm đúp không tạo hai dòng. */
const sending = new Map<string, Promise<CheckInResult>>();
/** Tăng mỗi khi số lần đổi tại chỗ, để kết quả tải về cũ hơn không đè lên. */
let epoch = 0;

interface CheckinsState {
  /** Mục chưa check-in hôm nay thì không có khóa. */
  counts: Record<string, number>;
  /** Hỏi API số lần của hôm nay; lỗi thì giữ nguyên số đang có. */
  loadToday: () => Promise<void>;
  /** Gửi một lần check-in; số lần chỉ tăng sau khi API nhận. */
  checkIn: (itemId: string, note: string) => Promise<CheckInResult>;
  /** Một dòng lịch sử đã bị xóa. */
  removed: (itemId: string, at: string) => void;
  /** Sang ngày mới: chưa mục nào check-in. */
  clear: () => void;
}

export const useCheckins = create<CheckinsState>()((set, get) => ({
  counts: {},

  loadToday: async () => {
    for (let attempt = 0; attempt < LOAD_ATTEMPTS; attempt++) {
      const started = epoch;
      try {
        const counts = await fetchTodayCounts(localDayStartIso(todayIso()));
        if (epoch === started) return set({ counts });
      } catch (error) {
        console.warn('Không tải được số check-in hôm nay.', error);
        return;
      }
    }
  },

  checkIn: (itemId, note) => {
    const existing = sending.get(itemId);
    if (existing) return existing;
    const request = (async (): Promise<CheckInResult> => {
      try {
        const row = await postCheckIn(itemId, note);
        epoch++;
        if (isToday(row.at)) set((s) => ({ counts: { ...s.counts, [itemId]: (s.counts[itemId] ?? 0) + 1 } }));
        return { ok: true };
      } catch (error) {
        if (!(error instanceof Rejected)) console.warn('Không check-in được.', error);
        return { ok: false, error: error instanceof Rejected ? error.message : FAILED };
      } finally {
        sending.delete(itemId);
      }
    })();
    sending.set(itemId, request);
    return request;
  },

  removed: (itemId, at) => {
    epoch++;
    const current = get().counts[itemId];
    if (!current || !isToday(at)) return;
    const { [itemId]: _, ...rest } = get().counts;
    set({ counts: current > 1 ? { ...rest, [itemId]: current - 1 } : rest });
  },

  clear: () => {
    epoch++;
    set({ counts: {} });
  },
}));
