import { X } from 'lucide-react';
import { diffDays, duration, formatDate } from '../../../shared/lib/dates';
import { Button } from '../../../shared/ui/Button';
import { DateInput } from '../../../shared/ui/DateInput';
import { Drawer } from '../../../shared/ui/Drawer';
import { pathTo, type Tree } from '../domain/tree';
import { TYPE_LABEL } from '../domain/types';
import { useData } from '../store/data';
import { useProjectRoute } from '../routing';
import { StatusDot, StatusSelect, TypeBadge } from './common';

export function DetailPanel({ tree }: { tree: Tree }) {
  const { itemId, openDetail } = useProjectRoute();
  const { update, setDates, shift, items } = useData();
  const node = itemId ? tree.byId[itemId] : undefined;

  if (!node) return null;
  const isParent = node.childIds.length > 0;

  return (
    <Drawer open side="right" title={`Chi tiết ${node.name}`} onClose={() => openDetail(null)}>
      <header className="flex items-center gap-2 border-b border-slate-200 px-4 py-3 dark:border-slate-800">
        <TypeBadge type={node.type} />
        <nav className="min-w-0 flex-1 truncate text-xs text-slate-500">
          {pathTo(items, node.id)
            .slice(0, -1)
            .map((p) => (
              <span key={p.id}>
                <button type="button" className="cursor-pointer hover:underline" onClick={() => openDetail(p.id)}>
                  {p.name}
                </button>
                {' / '}
              </span>
            ))}
        </nav>
        <Button variant="icon" size="sm" aria-label="Đóng" onClick={() => openDetail(null)}>
          <X className="size-5" />
        </Button>
      </header>

      <div className="flex-1 space-y-4 overflow-y-auto p-4">
        <label className="block">
          <span className="mb-1 block text-xs font-medium text-slate-500">Tên</span>
          <input
            className="field w-full text-base font-medium"
            value={node.name}
            onChange={(e) => update(node.id, { name: e.target.value })}
          />
        </label>

        <div>
          <span className="mb-1 block text-xs font-medium text-slate-500">Trạng thái</span>
          <StatusSelect value={node.status} disabled={isParent} onChange={(status) => update(node.id, { status })} />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <label className="block">
            <span className="mb-1 block text-xs font-medium text-slate-500">
              {isParent ? 'Bắt đầu (dời cả nhánh)' : 'Bắt đầu'}
            </span>
            <DateInput
              key={node.id}
              className="field w-full"
              value={node.start}
              onCommit={(value) => {
                if (isParent) shift(node.id, diffDays(node.start, value));
                else setDates(node.id, value, value > node.end ? value : node.end);
              }}
            />
          </label>
          <label className="block">
            <span className="mb-1 block text-xs font-medium text-slate-500">Kết thúc</span>
            <DateInput
              key={node.id}
              className="field w-full"
              value={node.end}
              min={node.start}
              disabled={isParent}
              onCommit={(value) => setDates(node.id, node.start, value)}
            />
          </label>
        </div>
        <p className="text-sm text-slate-500">
          {duration(node.start, node.end)} ngày
          {isParent &&
            ` · ${node.doneLeaves}/${node.totalLeaves} mục cuối nhánh đã xong · ngày kết thúc và trạng thái tính từ cấp con`}
        </p>

        <label className="block">
          <span className="mb-1 block text-xs font-medium text-slate-500">Mô tả</span>
          <textarea
            className="field min-h-28 w-full"
            placeholder={`Ghi chú cho ${TYPE_LABEL[node.type].toLowerCase()} này…`}
            value={node.description}
            onChange={(e) => update(node.id, { description: e.target.value })}
          />
        </label>

        {isParent && (
          <div>
            <span className="mb-1 block text-xs font-medium text-slate-500">Mục con ({node.childIds.length})</span>
            <ul className="divide-y divide-slate-100 rounded-md border border-slate-200 dark:divide-slate-800 dark:border-slate-800">
              {node.childIds.map((id) => {
                const child = tree.byId[id];
                return (
                  <li key={id}>
                    <button
                      type="button"
                      className="flex w-full cursor-pointer items-center gap-2 px-3 py-2 text-left text-sm hover:bg-slate-50 dark:hover:bg-slate-800"
                      onClick={() => openDetail(id)}
                    >
                      <StatusDot status={child.status} />
                      <span className="min-w-0 flex-1 truncate">{child.name}</span>
                      <span className="shrink-0 text-xs text-slate-500">
                        {formatDate(child.start)} – {formatDate(child.end)}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        )}
      </div>
    </Drawer>
  );
}
