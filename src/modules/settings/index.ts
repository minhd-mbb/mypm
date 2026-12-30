/** Cửa công khai của module Cài đặt. */
import { Settings } from '../../shared/ui/icons';
import { lazy } from 'react';
import { MODULE_LABEL } from '../../shared/domain/modules';
import type { ModuleDefinition } from '../../shared/module';

export const settingsModule: ModuleDefinition = {
  id: 'settings',
  label: MODULE_LABEL.settings,
  icon: Settings,
  Component: lazy(() => import('./SettingsModule')),
};
