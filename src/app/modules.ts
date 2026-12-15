import { mindmapsModule } from '../modules/mindmaps';
import { notesModule } from '../modules/notes';
import { projectsModule } from '../modules/projects';
import { reportsModule } from '../modules/reports';
import { settingsModule } from '../modules/settings';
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
 * Điểm duy nhất quyết định module nào hiện và mở được. Hiện chưa có người dùng nên mở hết.
 * Đây chỉ là điều khiển giao diện: khi có phân quyền, server vẫn phải tự kiểm tra mọi request.
 */
export const canAccess = (_module: ModuleDefinition): boolean => true;
