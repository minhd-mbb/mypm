import { useProjectTree } from '../store/useProjectTree';
import { useLock } from '../store/useLock';
import { useProjectsUi } from '../store/ui';

/** Badge ở thanh trạng thái khi đang khóa phạm vi. Không khóa thì không tải dữ liệu. */
export function LockBadge() {
  const locked = useProjectsUi((s) => s.lock !== null);
  return locked ? <Badge /> : null;
}

function Badge() {
  // Tải dữ liệu để biết tên node cả khi đang ở module khác.
  const { tree } = useProjectTree();
  const lockId = useLock();
  const setLock = useProjectsUi((s) => s.setLock);
  if (lockId === null || !tree.byId[lockId]) return null;
  return (
    <span
      role="status"
      aria-label="Đang lock phạm vi"
      className="flex min-w-0 items-center gap-1.5 rounded bg-lock px-2 font-semibold text-lock-ink"
    >
      <span className="min-w-0 truncate">Đang lock tại node {tree.byId[lockId].name}.</span>
      <button
        type="button"
        className="shrink-0 cursor-pointer underline focus-visible:ring-2 focus-visible:ring-offset-1 focus-visible:ring-focus focus-visible:ring-offset-surface focus-visible:outline-none"
        onClick={() => setLock(null)}
      >
        Thoát
      </button>
    </span>
  );
}
