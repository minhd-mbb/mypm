import { createContext } from 'react';

/** Rãnh chọn: các mục trong rãnh là lựa chọn, khác nút lệnh đứng riêng. */
export const TRACK = 'inline-flex flex-wrap items-center gap-0.5 rounded-lg border border-line bg-hover p-0.5';

/** `true` khi nút công cụ nằm trong một rãnh. */
export const TrackContext = createContext(false);
