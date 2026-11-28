/** Cửa công khai của module Dự án: bên ngoài chỉ được import từ file này. */
import { FolderKanban } from 'lucide-react';
import { lazy } from 'react';
import type { ModuleDefinition } from '../../shared/module';
import { useData } from './store/data';

export const projectsModule: ModuleDefinition = {
  id: 'projects',
  label: 'Dự án',
  icon: FolderKanban,
  Component: lazy(() => import('./ProjectsModule')),
};

/** Đưa dữ liệu dự án về dữ liệu giả lập ban đầu. */
export const resetProjectData = () => useData.getState().reset();
