import { Link } from 'react-router';
import { EmptyState } from '../ui/EmptyState';
import { ModuleFrame } from './ModuleFrame';

/** Trang cho URL không tồn tại. Cố ý không in lại đường dẫn người dùng đã nhập. */
export function NotFoundPage() {
  return (
    <ModuleFrame title="MyPM" heading={<span className="font-semibold">Không tìm thấy</span>}>
      <EmptyState
        title="Trang không tồn tại"
        description="Địa chỉ bạn mở không đúng hoặc đã thay đổi."
        action={
          <Link to="/" className="text-sm font-semibold text-link hover:underline">
            Về trang chính
          </Link>
        }
      />
    </ModuleFrame>
  );
}
