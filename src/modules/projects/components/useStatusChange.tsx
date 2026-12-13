import { useState, type ReactNode } from 'react';
import { Dialog } from '../../../shared/ui/Dialog';
import { setSubtreeStatus } from '../domain/status';
import { PARENT_STATUSES, STATUS_LABEL, STATUSES, type Computed, type ParentStatus, type Status } from '../domain/types';
import { useData } from '../store/data';
import { useRights, useRightsOf } from '../store/rights';

interface Pending {
  status: ParentStatus;
  changed: number;
  changedDone: number;
}

/**
 * Đổi trạng thái của mục bất kỳ (bảng Kanban). Mục cha chỉ đặt được To Do, Cancelled và phải xác nhận vì đổi cả
 * nhánh; đặt `dialog` vào cây giao diện.
 */
export function useStatusChanger(): {
  /** Trạng thái đặt được cho mục; rỗng khi người này chỉ xem. */
  allowedFor: (node: Computed) => readonly Status[];
  /** `run`: cách áp dụng riêng thay cho ghi thẳng, sau khi đã xác nhận. */
  choose: (node: Computed, status: Status, run?: () => void) => void;
  dialog: ReactNode;
} {
  const update = useData((s) => s.update);
  const apply = useData((s) => s.setSubtreeStatus);
  const [pending, setPending] = useState<(Pending & { run: () => void; draft: boolean }) | null>(null);
  const rights = useRightsOf();

  const allowedFor = (node: Computed): readonly Status[] =>
    !rights(node.id).edit ? [] : node.childIds.length > 0 ? PARENT_STATUSES : STATUSES;

  const choose = (node: Computed, status: Status, run?: () => void) => {
    if (status === node.status || !allowedFor(node).includes(status)) return;
    if (node.childIds.length === 0) {
      if (run) run();
      else update(node.id, { status });
      return;
    }
    const { changed, changedDone } = setSubtreeStatus(useData.getState().items, node.id, status as ParentStatus);
    setPending({
      status: status as ParentStatus,
      changed,
      changedDone,
      draft: !!run,
      run: run ?? (() => apply(node.id, status as ParentStatus)),
    });
  };

  const dialog = pending && (
    <Dialog
      open
      onClose={() => setPending(null)}
      title={`Chuyển ${pending.changed} mục sang ${STATUS_LABEL[pending.status]}?`}
      description={`${pending.changedDone ? `Trong đó ${pending.changedDone} mục đã Done. ` : ''}${pending.draft ? 'Chỉ ghi khi bấm Save hoặc hết giờ tự lưu.' : 'Có thể hoàn tác ngay sau đó.'}`}
      actions={[
        { label: 'Hủy', autoFocus: true },
        { label: 'Chuyển', variant: 'primary', onClick: pending.run },
      ]}
    />
  );

  return { allowedFor, choose, dialog };
}

/** Như `useStatusChanger`, gắn với một mục: dùng cho ô chọn và nút dot. */
export function useStatusChange(node: Computed): {
  allowed: readonly Status[];
  /** `false`: người này chỉ xem được mục. */
  edit: boolean;
  choose: (status: Status) => void;
  dialog: ReactNode;
} {
  const { allowedFor, choose, dialog } = useStatusChanger();
  const { edit } = useRights(node.id);
  return { allowed: allowedFor(node), edit, choose: (status) => choose(node, status), dialog };
}
