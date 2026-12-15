/** Tên và icon của các loại hình, dùng ở thanh khung và bảng "Đổi hình". */
import type { ReactNode } from 'react';
import { Circle, ShapeDiamond, ShapeRectangle, ShapeSquare, ShapeTriangle } from '../../../../shared/ui/icons';
import type { ShapeKind } from '../../domain/diagram';

const ICON = 'size-4';

export const SHAPES: { kind: ShapeKind; label: string; icon: ReactNode }[] = [
  { kind: 'square', label: 'Hình vuông', icon: <ShapeSquare className={ICON} /> },
  { kind: 'rectangle', label: 'Hình chữ nhật', icon: <ShapeRectangle className={ICON} /> },
  { kind: 'triangle', label: 'Hình tam giác', icon: <ShapeTriangle className={ICON} /> },
  { kind: 'diamond', label: 'Hình thoi', icon: <ShapeDiamond className={ICON} /> },
  { kind: 'circle', label: 'Hình tròn', icon: <Circle className={ICON} /> },
  { kind: 'ellipse', label: 'Hình oval', icon: <Circle className={`${ICON} scale-y-[0.65]`} /> },
];
