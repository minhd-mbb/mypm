/** Cửa công khai của module Dự án: bên ngoài chỉ được import từ file này. */
import { FolderKanban } from '../../shared/ui/icons';
import { lazy } from 'react';
import type { ModuleDefinition } from '../../shared/module';
export { SaveStatus as ProjectsStatus } from './sync/SaveStatus';
export { DbTarget as ProjectsDbTarget } from './sync/DbTarget';
export { isRole, ROLE_LABEL, ROLES, type Role } from './domain/access';
// Cho báo cáo check-in.
export { isCheckInRow, REPORT_LIMIT, type CheckInRow } from './domain/checkin';
export { buildTree, type Tree } from './domain/tree';
// Cho màn Ngày lễ ở Cài đặt.
export { holidayDates, isHoliday, MAX_HOLIDAY_NAME, MAX_HOLIDAY_RANGE, type Holiday } from './domain/holidays';
export type { Items, ItemType } from './domain/types';
export { fetchCheckInRange } from './sync/checkinApi';
export { useProjectTree } from './store/useProjectTree';
export { ScopeTree } from './components/Sidebar';
export { useLockedScope } from './store/useLock';
export { LockBadge as ProjectsLockBadge } from './components/LockBadge';
export { SheetDraftGuard as ProjectsSheetGuard } from './components/SheetDraftGuard';

export const projectsModule: ModuleDefinition = {
  id: 'projects',
  label: 'Dự án',
  icon: FolderKanban,
  Component: lazy(() => import('./ProjectsModule')),
};
