/** Kiểu CSS của chữ trong hình hoặc textbox; chưa định dạng thì không đặt gì để giữ kiểu mặc định của giao diện. */
import type { CSSProperties } from 'react';
import type { Formatted } from '../../domain/diagram';
import { inkOf } from './colors';

export function shapeTextStyle(shape: Formatted): CSSProperties {
  const style: CSSProperties = {};
  if (shape.bold) style.fontWeight = 700;
  if (shape.italic) style.fontStyle = 'italic';
  if (shape.underline) style.textDecoration = 'underline';
  if (shape.ink) style.color = inkOf(shape.ink);
  if (shape.size) style.fontSize = `${shape.size}px`;
  return style;
}
