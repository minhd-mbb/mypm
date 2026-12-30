/** Cửa công khai của module Free mindmap: bên ngoài chỉ được import từ file này. */
import { lazy } from 'react';
import { MODULE_LABEL } from '../../shared/domain/modules';
import type { ModuleDefinition } from '../../shared/module';
import { Network } from '../../shared/ui/icons';
export { SaveStatus as MindmapsStatus } from './sync/SaveStatus';

export const mindmapsModule: ModuleDefinition = {
  id: 'mindmaps',
  label: MODULE_LABEL.mindmaps,
  icon: Network,
  Component: lazy(() => import('./MindmapsModule')),
};
