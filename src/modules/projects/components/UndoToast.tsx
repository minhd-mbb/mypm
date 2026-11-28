import { useEffect } from 'react';
import { Toast } from '../../../shared/ui/Toast';
import { useProjectRoute } from '../routing';
import { useData } from '../store/data';
import { UNDO_DURATION, undoMessage } from './undo';

/**
 * Cơ hội hoàn tác sau khi đổi trạng thái cả nhánh hoặc co giãn ngày cấp dưới. Khi bảng chi tiết đang mở thì `UndoBar` trong
 * bảng đảm nhận. Rời module Dự án thì mất.
 */
export function UndoToast() {
  const undo = useData((s) => s.undo);
  const undoLast = useData((s) => s.undoLast);
  const dismiss = useData((s) => s.dismissUndo);
  const { itemId } = useProjectRoute();

  useEffect(() => () => useData.getState().dismissUndo(), []);

  if (!undo || itemId) return null;
  return (
    <Toast
      // Thao tác mới thì đếm lại từ đầu.
      key={undo.id}
      open
      duration={UNDO_DURATION}
      message={undoMessage(undo)}
      action={{ label: 'Hoàn tác', onClick: undoLast }}
      onClose={dismiss}
    />
  );
}
