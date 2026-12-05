import { useState, type ReactNode } from 'react';
import { Dialog } from '../../../shared/ui/Dialog';
import { setSubtreeStatus } from '../domain/status';
import { PARENT_STATUSES, STATUS_LABEL, STATUSES, type Computed, type ParentStatus, type Status } from '../domain/types';
import { useData } from '../store/data';
import { useRights } from '../store/rights';

interface Pending {
  status: ParentStatus;
  changed: number;
  changedDone: number;
}

/**
 * Đổi trạng thái của một mục, dùng chung cho ô chọn và nút dot. Mục cha chỉ đặt được To Do,
 * Cancelled và phải xác nhận vì đổi cả nhánh; đặt `dialog` vào cây giao diện.
 */
export function useStatusChange(node: Computed): {
  allowed: readonly Status[];
  /** `false`: người này chỉ xem được mục. */
  edit: boolean;
  choose: (status: Status) => void;
  dialog: ReactNode;
} {
  const update = useData((s) => s.update);
  const apply = useData((s) => s.setSubtreeStatus);
  const [pending, setPending] = useState<Pending | null>(null);
  const isParent = node.childIds.length > 0;
  const { edit } = useRights(node.id);
  const allowed: readonly Status[] = !edit ? [] : isParent ? PARENT_STATUSES : STATUSES;

  const choose = (status: Status) => {
    if (status === node.status || !allowed.includes(status)) return;
    if (!isParent) {
      update(node.id, { status });
      return;
    }
    const { changed, changedDone } = setSubtreeStatus(useData.getState().items, node.id, status as ParentStatus);
    setPending({ status: status as ParentStatus, changed, changedDone });
  };

  const dialog = pending && (
    <Dialog
      open
      onClose={() => setPending(null)}
      title={`Chuyển ${pending.changed} mục sang ${STATUS_LABEL[pending.status]}?`}
      description={`${pending.changedDone ? `Trong đó ${pending.changedDone} mục đã Done. ` : ''}Có thể hoàn tác ngay sau đó.`}
      actions={[
        { label: 'Hủy', autoFocus: true },
        { label: 'Chuyển', variant: 'primary', onClick: () => apply(node.id, pending.status) },
      ]}
    />
  );

  return { allowed, edit, choose, dialog };
}
