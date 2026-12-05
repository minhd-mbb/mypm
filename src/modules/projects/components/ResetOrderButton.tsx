import { ListRestart } from 'lucide-react';
import { useState } from 'react';
import { floatMessage } from '../../../shared/lib/floatMessage';
import { Button } from '../../../shared/ui/Button';
import { Dialog } from '../../../shared/ui/Dialog';
import { ROOT_KEY } from '../domain/order';
import { subtreeIds, type Tree } from '../domain/tree';
import { useProjectsUi } from '../store/ui';

/**
 * Xóa thứ tự tự xếp trong phạm vi đang xem (mục đang chọn và mọi cấp dưới; không có phạm vi là toàn bộ) để các mục
 * về lại theo ngày bắt đầu. Dùng chung cho Danh sách, Gantt, Mindmap.
 */
export function ResetOrderButton({ tree, scopeId }: { tree: Tree; scopeId: string | null }) {
  const order = useProjectsUi((s) => s.order);
  const resetOrder = useProjectsUi((s) => s.resetOrder);
  const [asking, setAsking] = useState(false);

  const inScope = scopeId && tree.byId[scopeId] ? new Set(subtreeIds(tree, scopeId)) : null;
  const keys = Object.keys(order);
  // Cha đã bị xóa không còn thấy được nên không đếm; đặt lại toàn bộ thì vẫn dọn luôn.
  const counted = keys.filter((key) => (inScope ? inScope.has(key) : key === ROOT_KEY || Object.hasOwn(tree.byId, key)));
  const removed = inScope ? counted : keys;

  return (
    <>
      <Button
        size="sm"
        iconStart={<ListRestart className="size-4" aria-hidden />}
        disabled={counted.length === 0}
        onClick={() => setAsking(true)}
      >
        Đặt lại thứ tự
      </Button>
      {asking && (
        <Dialog
          open
          onClose={() => setAsking(false)}
          title="Đặt lại thứ tự?"
          description={`Thứ tự tự xếp của ${counted.length} mục cha trong phạm vi này sẽ bị xóa, các mục về theo ngày bắt đầu. Không hoàn tác được.`}
          actions={[
            { label: 'Hủy', autoFocus: true },
            {
              label: 'Đặt lại',
              variant: 'primary',
              onClick: () => {
                resetOrder(removed);
                floatMessage.show({ content: 'Đã đặt lại thứ tự', highlight: 'success', timeout: 5 });
              },
            },
          ]}
        />
      )}
    </>
  );
}
