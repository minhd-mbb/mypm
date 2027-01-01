import { ResizeHandle } from '../ui/ResizeHandle';
import type { SidebarSize } from './sidebarWidth';

/** Mép phải của thanh bên; bấm đúp về độ rộng mặc định. */
export function SidebarHandle({ size }: { size: SidebarSize }) {
  const width = size.useWidth((s) => s.width);
  const setWidth = size.useWidth((s) => s.setWidth);
  return (
    <ResizeHandle
      label="Độ rộng thanh bên"
      value={width}
      min={size.min}
      max={size.max}
      step={size.step}
      resetValue={size.initial}
      onChange={setWidth}
      className="absolute inset-y-0 -right-1 z-40"
    />
  );
}
