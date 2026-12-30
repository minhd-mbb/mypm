import { mindmapsModule } from '../modules/mindmaps';
import { notesModule } from '../modules/notes';
import { projectsModule } from '../modules/projects';
import { reportsModule } from '../modules/reports';
import { settingsModule } from '../modules/settings';
import type { SessionUser } from '../shared/auth/session';
import type { ModuleDefinition } from '../shared/module';

/** Danh sách module theo thứ tự hiển thị; module đầu tiên là trang mặc định. */
export const MODULES: [ModuleDefinition, ...ModuleDefinition[]] = [
  projectsModule,
  mindmapsModule,
  notesModule,
  reportsModule,
  settingsModule,
];

/**
 * Điểm duy nhất quyết định module nào hiện và mở được.
 * Đây chỉ là điều khiển giao diện: server tự kiểm tra mọi request.
 */
export const canAccess = (module: ModuleDefinition, user: SessionUser | null): boolean =>
  user?.modules.some((id) => id === module.id) ?? false;
