/** Cửa công khai của module Free mindmap: bên ngoài chỉ được import từ file này. */
import { lazy } from 'react';
import type { ModuleDefinition } from '../../shared/module';
import { Network } from '../../shared/ui/icons';
export { SaveStatus as MindmapsStatus } from './sync/SaveStatus';

export const mindmapsModule: ModuleDefinition = {
  id: 'mindmaps',
  label: 'Free mindmap',
  icon: Network,
  Component: lazy(() => import('./MindmapsModule')),
};
