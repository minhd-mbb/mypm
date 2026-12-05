/** Cửa công khai của module Dự án: bên ngoài chỉ được import từ file này. */
import { FolderKanban } from 'lucide-react';
import { lazy } from 'react';
import type { ModuleDefinition } from '../../shared/module';
export { SaveStatus as ProjectsStatus } from './sync/SaveStatus';
export { DbTarget as ProjectsDbTarget } from './sync/DbTarget';
export { isRole, ROLE_LABEL, ROLES, type Role } from './domain/access';

export const projectsModule: ModuleDefinition = {
  id: 'projects',
  label: 'Dự án',
  icon: FolderKanban,
  Component: lazy(() => import('./ProjectsModule')),
};
