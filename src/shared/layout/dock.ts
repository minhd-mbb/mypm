import { createContext } from 'react';

/** Vùng module rộng từ chừng này thì khung chi tiết ghim bên phải. */
export const DOCK_MIN = 920;
/** Từ chừng này khung ghim rộng hơn. */
export const DOCK_WIDE = 1280;

/** Ô để ghim khung chi tiết; `null` khi không đủ chỗ. */
export const DockContext = createContext<HTMLElement | null>(null);
