import { Plus } from 'lucide-react';
import { Tooltip } from '../../../shared/ui/Tooltip';
import { childTypeOf } from '../domain/remove';
import { TYPE_LABEL, type Item } from '../domain/types';
import { useProjectRoute } from '../routing';
import { ROOT_PARENT } from '../url';

interface PlusProps {
  tip: string;
  label: string;
  className?: string;
  onClick: () => void;
}

/** Nút +: hiện khi trỏ vào vùng mang lớp `group` hoặc khi focus; trên cảm ứng luôn hiện. */
function PlusButton({ tip, label, className = '', onClick }: PlusProps) {
  return (
    <Tooltip content={tip}>
      <button
        type="button"
        aria-label={label}
        className={`inline-flex size-6 shrink-0 cursor-pointer items-center justify-center rounded text-secondary opacity-0 group-hover:opacity-100 hover:bg-hover hover:text-ink focus:opacity-100 focus-visible:ring-3 focus-visible:ring-focus/40 focus-visible:outline-none pointer-coarse:size-8 pointer-coarse:opacity-100 ${className}`}
        // Không để bấm nút làm mở nhánh, kéo nút hoặc mở chi tiết của mục.
        onPointerDown={(e) => e.stopPropagation()}
        onClick={(e) => {
          e.stopPropagation();
          onClick();
        }}
      >
        <Plus className="size-4" aria-hidden />
      </button>
    </Tooltip>
  );
}

/** Thêm cấp dưới ngay trên một mục. Subtask không có cấp dưới nên không có nút. */
export function AddButton({ node, className }: { node: Item; className?: string }) {
  const { openCreate } = useProjectRoute();
  const child = childTypeOf(node.type);
  if (!child) return null;
  return (
    <PlusButton
      tip={`Thêm ${TYPE_LABEL[child]}`}
      label={`Thêm ${TYPE_LABEL[child]} vào ${node.name}`}
      className={className}
      onClick={() => openCreate(node.id)}
    />
  );
}

/** Thêm Space, đặt ở mục gốc của thanh bên. */
export function AddSpaceButton({ onOpen }: { onOpen: () => void }) {
  const { openCreate } = useProjectRoute();
  const label = `Thêm ${TYPE_LABEL.space}`;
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
