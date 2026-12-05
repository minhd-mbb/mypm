/**
 * Float message: thông báo ngắn tự đóng. Gọi được từ bất kỳ đâu; `FloatMessages` (gắn một lần ở khung
 * ứng dụng) hiển thị. Thuộc tính: docs/COMPONENTS.md.
 */
import { create } from 'zustand';
import { DEFAULT_FROST } from './frosted';

export type FloatHighlight = false | 'success' | 'warning' | 'error' | 'info';
export type FloatLocation = 'top-right' | 'bottom-right' | 'top-center';

export interface FloatMessageOptions {
  /** Chỉ hiện dạng chữ. */
  content: string;
  /** `action`: hiện ngay; `load`: chờ trang tải xong. */
  startEvent?: 'action' | 'load';
  /** Giây. */
  timeout?: number;
  highlight?: FloatHighlight;
  location?: FloatLocation;
  /** 1–10, số lớn đứng trên. */
  order?: number;
  category?: string;
  closeButton?: boolean;
  /** Độ đục của lớp nền, 0–100. */
  frosted?: number;
}

export interface FloatItem extends Required<Omit<FloatMessageOptions, 'startEvent'>> {
  id: number;
  /** Đổi khi gọi lại cùng thông báo, để đếm giờ lại. */
  revision: number;
  /** Thứ tự gọi: bằng `order` thì cái mới đứng trên. */
  seq: number;
  open: boolean;
  /** Đang chờ trang tải xong. */
  waiting: boolean;
}

const DEFAULT_TIMEOUT = 10;
const DEFAULT_ORDER = 5;
/** Thời gian trượt ra: 0,7 lần tốc độ chuẩn 200ms. Khớp với `index.css`. */
export const FLOAT_EXIT_MS = 290;

export const useFloatMessages = create<{ items: FloatItem[] }>()(() => ({ items: [] }));

let sequence = 0;
const items = () => useFloatMessages.getState().items;
const setItems = (next: FloatItem[]) => useFloatMessages.setState({ items: next });

export const byPriority = (a: FloatItem, b: FloatItem): number => b.order - a.order || b.seq - a.seq;

function close(match: (item: FloatItem) => boolean): void {
  const closing = new Set(items().filter(match).map((item) => item.id));
  if (closing.size === 0) return;
  setItems(items().map((item) => (closing.has(item.id) ? { ...item, open: false } : item)));
  // Giữ lại trong lúc trượt ra.
  setTimeout(() => setItems(items().filter((item) => item.open || !closing.has(item.id))), FLOAT_EXIT_MS);
}

export const floatMessage = {
  /** Trả mã để đóng sớm bằng `dismiss`. */
  show({
    content,
    startEvent = 'action',
    timeout = DEFAULT_TIMEOUT,
    highlight = false,
    location = 'top-right',
    order = DEFAULT_ORDER,
    category = 'default',
    closeButton = true,
    frosted = DEFAULT_FROST,
  }: FloatMessageOptions): number {
    const seq = ++sequence;
    if (content.trim() === '') return seq;
    const same = items().find(
      (item) => item.open && item.content === content && item.category === category && item.location === location,
    );
    const waiting = startEvent === 'load' && document.readyState !== 'complete';
    const item: FloatItem = {
      id: same?.id ?? seq,
      revision: same ? same.revision + 1 : 0,
      seq,
      open: true,
      waiting,
      content,
      timeout: Number.isFinite(timeout) && timeout > 0 ? timeout : DEFAULT_TIMEOUT,
      highlight,
      location,
      order: Number.isFinite(order) ? Math.min(10, Math.max(1, Math.round(order))) : DEFAULT_ORDER,
      category,
      closeButton,
      frosted,
    };
    setItems([...items().filter((other) => other.id !== item.id), item]);
    if (waiting) {
      window.addEventListener(
        'load',
        () => setItems(items().map((other) => (other.id === item.id ? { ...other, waiting: false } : other))),
        { once: true },
      );
    }
    return item.id;
  },
  dismiss: (id: number): void => close((item) => item.id === id),
  dismissCategory: (category: string): void => close((item) => item.category === category),
  /** Bỏ hết ngay, ví dụ khi đăng xuất. */
  clear: (): void => setItems([]),
};
