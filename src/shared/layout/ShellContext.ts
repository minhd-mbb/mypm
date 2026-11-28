import { createContext, type ReactNode } from 'react';

interface Shell {
  /** Danh sách chuyển module, hiển thị trong menu trượt ở màn hình hẹp. */
  renderModuleMenu: (onNavigate: () => void) => ReactNode;
}

export const ShellContext = createContext<Shell>({ renderModuleMenu: () => null });
