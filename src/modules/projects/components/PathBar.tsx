import { floatMessage } from '../../../shared/lib/floatMessage';
import { pathTo } from '../domain/tree';
import { useProjectRoute } from '../routing';
import { useData } from '../store/data';
import { useProjectsUi } from '../store/ui';
import { useLock } from '../store/useLock';

/**
 * Đường dẫn đủ từ Space tới node đang chọn, phần nào cũng bấm được. Bấm ra ngoài vùng lock thì lock chuyển
 * sang node vừa bấm.
 */
export function PathBar() {
  const { scopeId, setScope } = useProjectRoute();
  const items = useData((s) => s.items);
  const lockId = useLock();
  const path = scopeId ? pathTo(items, scopeId) : [];

  const go = (id: string) => {
    if (id === scopeId) return;
    if (lockId && !pathTo(items, id).some((p) => p.id === lockId)) {
      useProjectsUi.getState().setLock(id);
      floatMessage.show({ content: `Đã lock tại node ${items[id].name}`, highlight: 'info', timeout: 5 });
    }
    setScope(id);
  };

  return (
    <nav aria-label="Đường dẫn" className="mr-auto flex min-w-0 flex-wrap items-center gap-x-1 text-sm">
      {path.length === 0 && <span className="font-semibold">MyPM</span>}
      {path.map((p, i) => {
        const current = i === path.length - 1;
        return (
          <span key={p.id} className="flex min-w-0 items-center gap-1">
            {i > 0 && <span className="text-muted">/</span>}
            <button
              type="button"
              aria-current={current ? 'location' : undefined}
              className={`max-w-48 cursor-pointer truncate rounded hover:underline focus-visible:ring-2 focus-visible:ring-offset-1 focus-visible:ring-focus focus-visible:ring-offset-surface focus-visible:outline-none ${current ? 'font-semibold' : 'text-secondary'}`}
              onClick={() => go(p.id)}
            >
              {p.name}
            </button>
          </span>
        );
      })}
    </nav>
  );
}
