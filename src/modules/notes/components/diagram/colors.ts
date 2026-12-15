/** Màu trong biểu đồ: tên lưu trong note, giá trị lấy từ token đang có của Free mindmap nên đổi theo theme. */
import type { ColorSwatchOption } from '../../../../shared/ui/ColorSwatches';
import { DIAGRAM_COLORS, type DiagramColor } from '../../domain/diagram';

export const inkOf = (color: DiagramColor | null): string => (color ? `var(--color-mind-${color}-border)` : 'var(--color-text-primary)');

/** Nền nhạt cùng màu để chữ trong hình vẫn đọc được. */
export const tintOf = (color: DiagramColor | null): string =>
  color ? `color-mix(in srgb, var(--color-mind-${color}-border) 18%, transparent)` : 'transparent';

const NAMES: Record<DiagramColor, [string, string]> = {
  red: ['Đỏ', 'bg-mind-red'],
  orange: ['Cam', 'bg-mind-orange'],
  yellow: ['Vàng', 'bg-mind-yellow'],
  green: ['Xanh lá', 'bg-mind-green'],
  blue: ['Xanh dương', 'bg-mind-blue'],
  purple: ['Tím', 'bg-mind-purple'],
};

export const COLOR_OPTIONS: ColorSwatchOption[] = DIAGRAM_COLORS.map((id) => ({ id, label: NAMES[id][0], className: NAMES[id][1] }));
