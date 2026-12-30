/** Chức năng ở thanh trái, dùng chung cho API (chốt chặn) và giao diện (chỉ ẩn). */
export const MODULE_IDS = ['projects', 'mindmaps', 'notes', 'reports', 'settings'] as const;
export type ModuleId = (typeof MODULE_IDS)[number];

export const MODULE_LABEL: Record<ModuleId, string> = {
  projects: 'Dự án',
  mindmaps: 'Free mindmap',
  notes: 'Notes',
  reports: 'Báo cáo',
  settings: 'Cài đặt',
};

export const isModuleId = (value: unknown): value is ModuleId => MODULE_IDS.includes(value as ModuleId);

/** Chức năng được dùng: database lưu phần bị tắt, nên chức năng thêm sau này bật sẵn cho mọi người. */
export const allowedModules = (role: string, blocked: readonly string[]): ModuleId[] =>
  role === 'superadmin' ? [...MODULE_IDS] : MODULE_IDS.filter((id) => !blocked.includes(id));
