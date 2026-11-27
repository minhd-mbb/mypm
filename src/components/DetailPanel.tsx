import { X } from 'lucide-react';
import { useEffect } from 'react';
import { diffDays, duration, formatDate } from '../domain/dates';
import { pathTo, type Tree } from '../domain/tree';
import { TYPE_LABEL } from '../domain/types';
import { useData } from '../store/data';
import { useUi } from '../store/ui';
import { DateInput, StatusDot,StatusSelect, TypeBadge } from './common';

export function DetailPanel({ tree }: { tree: Tree }) {
  const detailId = useUi((s) => s.detailId);
  const openDetail = useUi((s) => s.openDetail);
  const { update, setDates, shift, items } = useData();
  const node = detailId ? tree.byId[detailId] : undefined;
  const visible = !!node;

  useEffect(() => {
    if (!visible) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && openDetail(null);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [visible, openDetail]);

  if (!node) return null;
  const isParent = node.childIds.length > 0;

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-950/30" onClick={() => openDetail(null)}>
      <aside
        role="dialog"
        aria-label={`Chi tiết ${node.name}`}
        className="flex h-full w-full max-w-md flex-col border-l border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900"
        onClick={(e) => e.stopPropagation()}
      >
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
          <button type="button" className="icon-btn" aria-label="Đóng" onClick={() => openDetail(null)}>
            <X className="size-5" />
          </button>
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
      </aside>
    </div>
  );
}
