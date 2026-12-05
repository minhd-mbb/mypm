/** Hộp thoại đổi mật khẩu đang mở hay không. Giữ ngoài menu để không mất khi menu trượt đóng. */
import { create } from 'zustand';

export const useAccount = create<{ changing: boolean; openChange: () => void; closeChange: () => void }>()((set) => ({
  changing: false,
  openChange: () => set({ changing: true }),
  closeChange: () => set({ changing: false }),
}));
