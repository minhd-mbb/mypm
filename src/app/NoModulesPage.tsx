import { ModuleFrame } from '../shared/layout/ModuleFrame';
import { EmptyState } from '../shared/ui/EmptyState';

/** Người đăng nhập bị tắt mọi chức năng. */
export function NoModulesPage() {
  return (
    <ModuleFrame title="MyPM" heading={<span className="font-semibold">MyPM</span>}>
      <EmptyState title="Chưa được cấp chức năng nào" description="Liên hệ quản trị để được cấp quyền." />
    </ModuleFrame>
  );
}
