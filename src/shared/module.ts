import type { AppIcon } from './ui/icons';
import type { ComponentType, LazyExoticComponent } from 'react';

/** Khai báo của một module. URL của module là `/<id>/<chức năng>`. */
export interface ModuleDefinition {
  /** Đoạn đầu của URL: chữ thường, số, gạch nối. */
  id: string;
  label: string;
  icon: AppIcon;
  /** Tự khai báo các route chức năng con của module. */
  Component: LazyExoticComponent<ComponentType>;
  /**
   * Thay cho liên kết trên cột icon (máy tính), ví dụ một nút mở menu. Nhận sẵn `className` của mục trên cột. Nằm
   * trong gói chính nên phải nhẹ. Menu trượt trên màn hẹp vẫn dùng liên kết thường.
   */
  RailItem?: ComponentType<{ className: string; onNavigate?: () => void }>;
}
