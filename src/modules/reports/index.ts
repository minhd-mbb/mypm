/** Cửa công khai của module Báo cáo: bên ngoài chỉ được import từ file này. */
import { ChartColumn } from '../../shared/ui/icons';
import { lazy } from 'react';
import { MODULE_LABEL } from '../../shared/domain/modules';
import type { ModuleDefinition } from '../../shared/module';

export const reportsModule: ModuleDefinition = {
  id: 'reports',
  label: MODULE_LABEL.reports,
  icon: ChartColumn,
  Component: lazy(() => import('./ReportsModule')),
};
