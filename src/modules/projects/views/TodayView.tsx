import { Sun } from 'lucide-react';
import { useMemo } from 'react';
import { formatShort } from '../../../shared/lib/dates';
import { EmptyState } from '../../../shared/ui/EmptyState';
import { rowTone, TypeBadge, UrgentFlag } from '../components/common';
import { StatusField } from '../components/StatusField';
import { RemoveToday } from '../components/TodayButton';
import { pathTo, type Tree } from '../domain/tree';
import { isClosed, type Computed } from '../domain/types';
import { useProjectRoute } from '../routing';
import { useData } from '../store/data';
import { useRightsOf } from '../store/rights';
import { useToday } from '../store/today';

/** Chưa xong trước, rồi theo ngày kết thúc (trống ở cuối), rồi theo tên. */
const byUrgency = (a: Computed, b: Computed) =>
  Number(isClosed(a.status)) - Number(isClosed(b.status)) ||
  (a.end ?? '9999').localeCompare(b.end ?? '9999') ||
  a.name.localeCompare(b.name, 'vi') ||
  a.id.localeCompare(b.id);

/** Việc đã đánh dấu Today, không phụ thuộc node đang chọn hay vùng khóa. */
export function TodayView({ tree }: { tree: Tree }) {
  const ids = useToday((s) => s.ids);
  const items = useData((s) => s.items);
  const { openDetail } = useProjectRoute();
  const nodes = useMemo(() => ids.flatMap((id) => (tree.byId[id] ? [tree.byId[id]] : [])).sort(byUrgency), [ids, tree]);

  if (nodes.length === 0) {
    return (
      <EmptyState
        title="Chưa có việc nào cho hôm nay"
        description="Mở Chi tiết một mục rồi bấm nút Today, hoặc kéo card vào cột Today ở Kanban."
      />
    );
  }
  return (
    <div className="h-full overflow-y-auto p-3">
      <ul aria-label="Việc hôm nay" className="mx-auto max-w-3xl divide-y divide-line rounded-xl border border-line bg-surface">
        {nodes.map((node) => (
          <TodayRow
            key={node.id}
            node={node}
            path={pathTo(items, node.id)
              .slice(0, -1)
              .map((p) => p.name)
              .join(' / ')}
            onOpen={openDetail}
          />
        ))}
      </ul>
    </div>
  );
}

function TodayRow({ node, path, onOpen }: { node: Computed; path: string; onOpen: (id: string) => void }) {
  const rights = useRightsOf()(node.id);
  const tone = rowTone(node);
  const closed = isClosed(node.status);
  return (
    <li data-item={node.id} className={`flex flex-wrap items-center gap-x-3 gap-y-1 px-3 py-2 text-sm ${tone.row}`}>
      <Sun className="size-4 shrink-0 text-muted" aria-hidden />
      <div className={`min-w-40 flex-1 ${closed ? 'opacity-60' : ''}`}>
        <div className="flex min-w-0 items-center gap-2">
          <TypeBadge type={node.type} />
          <button
            type="button"
            className={`cursor-pointer truncate text-left font-medium hover:underline ${tone.name}`}
            onClick={() => onOpen(node.id)}
          >
            {node.name}
          </button>
          <UrgentFlag node={node} />
        </div>
        {path && <p className="truncate text-xs text-secondary">{path}</p>}
      </div>
      <fieldset disabled={!rights.edit} className="contents">
        <StatusField node={node} />
      </fieldset>
      <span className="w-14 text-right text-xs text-secondary tabular-nums">{node.end ? formatShort(node.end) : '—'}</span>
      <RemoveToday id={node.id} name={node.name} />
    </li>
  );
}
