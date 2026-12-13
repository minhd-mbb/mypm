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
}
