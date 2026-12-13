/** Cửa công khai của module Báo cáo: bên ngoài chỉ được import từ file này. */
import { ChartColumn } from '../../shared/ui/icons';
import { lazy } from 'react';
import type { ModuleDefinition } from '../../shared/module';

export const reportsModule: ModuleDefinition = {
  id: 'reports',
  label: 'Báo cáo',
  icon: ChartColumn,
  Component: lazy(() => import('./ReportsModule')),
};
