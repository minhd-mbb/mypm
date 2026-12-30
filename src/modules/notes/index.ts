/** Cửa công khai của module Notes: bên ngoài chỉ được import từ file này. */
import { lazy } from 'react';
import { MODULE_LABEL } from '../../shared/domain/modules';
import type { ModuleDefinition } from '../../shared/module';
import { Notebook } from '../../shared/ui/icons';
import { NotesRailMenu } from './components/NotesRailMenu';
export { SaveStatus as NotesStatus } from './sync/SaveStatus';

export const notesModule: ModuleDefinition = {
  id: 'notes',
  label: MODULE_LABEL.notes,
  icon: Notebook,
  Component: lazy(() => import('./NotesModule')),
  RailItem: NotesRailMenu,
};
