/** Nút phóng to, về 100%, thu nhỏ, toàn màn hình; đặt trên avatar ở thanh bên trái (điện thoại: trong menu). */
import { useEffect } from 'react';
import { useDisplay, ZOOM_LEVELS } from '../shared/lib/display';
import { Button } from '../shared/ui/Button';
import { FullscreenEnter, FullscreenExit, RotateCcw, ZoomIn, ZoomOut } from '../shared/ui/icons';
import { Tooltip } from '../shared/ui/Tooltip';

/** iPhone không cho phần tử nào toàn màn hình. */
const canFullscreen = () => document.fullscreenEnabled === true;
const enter = () => document.documentElement.requestFullscreen().catch(() => {});

export function DisplayControls({ layout }: { layout: 'rail' | 'list' }) {
  const zoom = useDisplay((s) => s.zoom);
  const fullscreen = useDisplay((s) => s.fullscreen);
  const setZoom = useDisplay((s) => s.setZoom);
  const setFullscreen = useDisplay((s) => s.setFullscreen);

  useEffect(() => {
    document.documentElement.style.setProperty('zoom', String(zoom));
    // Cho chỗ cần đứng ngoài việc phóng (Mindmap).
    document.documentElement.style.setProperty('--app-zoom', String(zoom));
  }, [zoom]);

  useEffect(() => {
    // Thoát bằng Esc cũng tới đây.
    const sync = () => setFullscreen(!!document.fullscreenElement);
    document.addEventListener('fullscreenchange', sync);
    // Trình duyệt không cho tự bật lúc tải trang: lần trước đang bật thì bật lại ở cú bấm đầu tiên.
    const restore = () => {
      if (useDisplay.getState().fullscreen && canFullscreen() && !document.fullscreenElement) void enter();
    };
    window.addEventListener('click', restore, { once: true, capture: true });
    return () => {
      document.removeEventListener('fullscreenchange', sync);
      window.removeEventListener('click', restore, { capture: true });
    };
  }, [setFullscreen]);

  const level = ZOOM_LEVELS.indexOf(zoom as (typeof ZOOM_LEVELS)[number]);
  const fullLabel = fullscreen ? 'Thoát toàn màn hình' : 'Toàn màn hình';
  const items = [
    { label: 'Phóng to', Icon: ZoomIn, disabled: level === ZOOM_LEVELS.length - 1, run: () => setZoom(ZOOM_LEVELS[level + 1]) },
    { label: 'Về cỡ 100%', Icon: RotateCcw, disabled: zoom === 1, run: () => setZoom(1) },
    { label: 'Thu nhỏ', Icon: ZoomOut, disabled: level === 0, run: () => setZoom(ZOOM_LEVELS[level - 1]) },
    ...(canFullscreen()
      ? [
          {
            label: fullLabel,
            Icon: fullscreen ? FullscreenExit : FullscreenEnter,
            disabled: false,
            run: () => void (document.fullscreenElement ? document.exitFullscreen() : enter()),
          },
        ]
      : []),
  ];

  return (
    <div className={layout === 'rail' ? 'flex flex-col items-center gap-1' : 'flex justify-center gap-2 border-t border-line p-2'}>
      {items.map(({ label, Icon, disabled, run }) => (
        <Tooltip key={label} content={label}>
          <Button variant="icon" size="sm" aria-label={label} disabled={disabled} onClick={run}>
            <Icon className="size-5" />
          </Button>
        </Tooltip>
      ))}
    </div>
  );
}
