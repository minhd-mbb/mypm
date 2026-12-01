import { ResizeHandle } from '../ui/ResizeHandle';
import { SIDEBAR_MAX, SIDEBAR_MIN, SIDEBAR_STEP, useSidebarWidth } from './sidebarWidth';

/** Mép phải của thanh bên; bấm đúp về rộng nhất. */
export function SidebarHandle() {
  const width = useSidebarWidth((s) => s.width);
  const setWidth = useSidebarWidth((s) => s.setWidth);
  return (
    <ResizeHandle
      label="Độ rộng thanh bên"
      value={width}
      min={SIDEBAR_MIN}
      max={SIDEBAR_MAX}
      step={SIDEBAR_STEP}
      resetValue={SIDEBAR_MAX}
      onChange={setWidth}
      className="absolute inset-y-0 -right-1 z-40"
    />
  );
}
