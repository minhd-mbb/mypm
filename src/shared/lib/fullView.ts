/** Số view đang phủ toàn màn hình (Excel, Mindmap): lúc đó khung chi tiết không ghim được vì sẽ bị khuất. */
import { useEffect } from 'react';
import { create } from 'zustand';

export const useFullViewStore = create<{ count: number }>()(() => ({ count: 0 }));

/** View tự báo khi đang phủ toàn màn hình. */
export function useFullView(full: boolean): void {
  useEffect(() => {
    if (!full) return;
    useFullViewStore.setState((s) => ({ count: s.count + 1 }));
    return () => useFullViewStore.setState((s) => ({ count: Math.max(0, s.count - 1) }));
  }, [full]);
}
