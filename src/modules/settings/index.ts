/** Cửa công khai của module Cài đặt. */
import { Settings } from '../../shared/ui/icons';
import { lazy } from 'react';
import type { ModuleDefinition } from '../../shared/module';

export const settingsModule: ModuleDefinition = {
  id: 'settings',
  label: 'Cài đặt',
  icon: Settings,
  Component: lazy(() => import('./SettingsModule')),
};
