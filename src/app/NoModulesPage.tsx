import { ModuleFrame } from '../shared/layout/ModuleFrame';
import { EmptyState } from '../shared/ui/EmptyState';

/** Người đăng nhập bị tắt mọi chức năng. */
export function NoModulesPage() {
  return (
    <ModuleFrame title="MyPM" heading={<h1 className="font-semibold">MyPM</h1>}>
      <EmptyState title="Chưa được cấp chức năng nào" description="Liên hệ quản trị để được cấp quyền." />
    </ModuleFrame>
  );
}
