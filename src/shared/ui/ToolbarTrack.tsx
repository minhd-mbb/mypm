import type { ReactNode } from 'react';
import { TRACK, TrackContext } from './track';

export interface ToolbarTrackProps {
  /** Tên của nhóm cho trình đọc màn hình. */
  label: string;
  children: ReactNode;
}

/** Rãnh cho một nhóm `ToolbarButton` bật tắt; các nút giữ nguyên `aria-pressed`. */
export function ToolbarTrack({ label, children }: ToolbarTrackProps) {
  return (
    <div role="group" aria-label={label} className={TRACK}>
      <TrackContext.Provider value>{children}</TrackContext.Provider>
    </div>
  );
}
