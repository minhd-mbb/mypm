/** Nhánh đang đóng của từng bản vẽ, nhớ trong trình duyệt. Mặc định mở hết. */
import { create } from 'zustand';

const KEY = 'mypm-mindmaps-open';

/** Dữ liệu trong trình duyệt không tin cậy: chỉ nhận khóa dạng `mã:mã`. */
function read(): Record<string, true> {
  try {
    const keys: unknown = JSON.parse(localStorage.getItem(KEY) ?? '[]');
    if (!Array.isArray(keys)) return {};
    return Object.fromEntries(keys.filter((k) => typeof k === 'string' && /^[a-z0-9-]+:[a-z0-9-]+$/.test(k)).map((k) => [k, true]));
  } catch {
    return {};
  }
}

interface OpenState {
  closed: Record<string, true>;
  /** `true`: mở; `false`: đóng. */
  set: (changes: Record<string, boolean>) => void;
}

export const useOpenNodes = create<OpenState>()((set, get) => ({
  closed: read(),
  set: (changes) => {
    const closed = { ...get().closed };
    for (const [key, open] of Object.entries(changes)) {
      if (open) delete closed[key];
      else closed[key] = true;
    }
    set({ closed });
    try {
      localStorage.setItem(KEY, JSON.stringify(Object.keys(closed)));
    } catch {
      // Hết chỗ hoặc bị chặn: chỉ không nhớ được.
    }
  },
}));
