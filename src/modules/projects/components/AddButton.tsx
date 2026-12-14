import { PlusButton } from '../../../shared/ui/PlusButton';
import { childTypeOf } from '../domain/remove';
import { TYPE_LABEL, type Item } from '../domain/types';
import { useProjectRoute } from '../routing';
import { useRights, useRole } from '../store/rights';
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
