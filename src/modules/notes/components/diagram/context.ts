/** Thứ các hình và đường cần từ vùng vẽ, để không phải nhét hàm vào dữ liệu của React Flow. */
import { createContext, useContext } from 'react';
import type { Diagram } from '../../domain/diagram';

export interface DiagramContextValue {
  data: Diagram;
  editing: boolean;
  selected: string | null;
  /** Hình đang chọn ở chế độ đổi cỡ: điểm nối thành điểm kéo. */
  resizing: boolean;
  /** Đối tượng đang gõ chữ. */
  typing: string | null;
  commit: (next: Diagram) => void;
  select: (id: string | null) => void;
  setResizing: (on: boolean) => void;
  setTyping: (id: string | null) => void;
  /** Xem trước khi đang kéo (chưa ghi); `null` là thôi xem trước. */
  preview: (next: Diagram | null) => void;
}

export const DiagramContext = createContext<DiagramContextValue | null>(null);

export function useDiagram(): DiagramContextValue {
  const value = useContext(DiagramContext);
  if (!value) throw new Error('Thiếu DiagramContext.');
  return value;
}
