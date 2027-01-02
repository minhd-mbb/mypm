import { Button } from '../../../shared/ui/Button';
import { Plus } from '../../../shared/ui/icons';
import { PlusButton } from '../../../shared/ui/PlusButton';
import { childTypeOf } from '../domain/remove';
import { TYPE_LABEL, type Item } from '../domain/types';
import { useProjectRoute } from '../routing';
import { useRights, useRightsOf, useRole } from '../store/rights';
import { ROOT_PARENT } from '../url';

/** Thêm cấp dưới ngay trên một mục. Subtask không có cấp dưới nên không có nút. `onAdd`: tạo ngay thay vì mở bảng thêm. */
export function AddButton({ node, className, onAdd }: { node: Item; className?: string; onAdd?: () => void }) {
  const { openCreate } = useProjectRoute();
  const child = childTypeOf(node.type);
  const { add } = useRights(node.id);
  if (!child || !add) return null;
  return (
    <PlusButton
      tip={`Thêm ${TYPE_LABEL[child]}`}
      label={`Thêm ${TYPE_LABEL[child]} vào ${node.name}`}
      className={className}
      onClick={onAdd ?? (() => openCreate(node.id))}
    />
  );
}

/**
 * Nút chính ở đầu trang: thêm cấp con của node đang chọn, mở cùng bảng thêm với nút +. Không chọn node là thêm Space.
 * Không có quyền, hoặc node không thêm con được, thì ẩn. Điện thoại không hiện (bố cục điện thoại giữ nguyên).
 */
export function HeaderAddButton({ node }: { node?: Item }) {
  const { openCreate } = useProjectRoute();
  const rightsOf = useRightsOf();
  const superadmin = useRole() === 'superadmin';
  const child = node ? childTypeOf(node.type) : 'space';
  if (!child || !(node ? rightsOf(node.id).add : superadmin)) return null;
  return (
    <Button
      variant="primary"
      size="sm"
      className="max-sm:hidden"
      icon={<Plus className="size-4" aria-hidden />}
      onClick={() => openCreate(node?.id ?? ROOT_PARENT)}
    >
      {`Thêm ${TYPE_LABEL[child]}`}
    </Button>
  );
}

/** Thêm Space, đặt ở mục gốc của thanh bên. */
export function AddSpaceButton({ onOpen }: { onOpen: () => void }) {
  const { openCreate } = useProjectRoute();
  const label = `Thêm ${TYPE_LABEL.space}`;
  // Chỉ Superadmin tạo Space.
  if (useRole() !== 'superadmin') return null;
  return (
    <PlusButton
      tip={label}
      label={label}
      onClick={() => {
        openCreate(ROOT_PARENT);
        // Đóng menu trượt trên điện thoại.
        onOpen();
      }}
    />
  );
}
