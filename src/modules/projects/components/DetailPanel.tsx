import { Flame, X } from 'lucide-react';
import { useState } from 'react';
import { diffDays, duration, formatDate } from '../../../shared/lib/dates';
import { Button } from '../../../shared/ui/Button';
import { DateInput } from '../../../shared/ui/DateInput';
import { Dialog } from '../../../shared/ui/Dialog';
import { Drawer } from '../../../shared/ui/Drawer';
import { MAX_DESCRIPTION_LENGTH, MAX_NAME_LENGTH } from '../domain/changes';
import { fullKey } from '../domain/identity';
import { pathTo, progressPercent, type Tree } from '../domain/tree';
import { isClosed, TYPE_LABEL } from '../domain/types';
import { useData } from '../store/data';
import { changedText, useDrafts } from '../store/drafts';
import { useProjectRoute } from '../routing';
import { rowTone, StatusIcon, TypeBadge, UrgentFlag } from './common';
import { StatusField } from './StatusField';
import { UndoBar } from './UndoBar';

export function DetailPanel({ tree }: { tree: Tree }) {
  const { itemId, openDetail } = useProjectRoute();
  const { setDates, shift, setUrgent, items, undo } = useData();
  const node = itemId ? tree.byId[itemId] : undefined;
  const { drafts, edit, discard, save } = useDrafts();
  /** Việc đang chờ người dùng quyết định về chữ chưa lưu. */
  const [leaving, setLeaving] = useState<(() => void) | null>(null);
  const [saving, setSaving] = useState(false);

  if (!node) return null;
  const isParent = node.childIds.length > 0;
  const closed = isClosed(node.status);
  const noProgress = progressPercent(node) === null;
  const draft = drafts[node.id];
  const dirty = Object.keys(changedText(draft, node)).length > 0;

  const saveText = async () => {
    setSaving(true);
    const saved = await save(node.id);
    setSaving(false);
    return saved;
  };
  /** Đóng bảng hoặc sang mục khác: còn chữ chưa lưu thì hỏi trước. */
  const go = (id: string | null) => {
    if (dirty) setLeaving(() => () => openDetail(id));
    else openDetail(id);
  };

  return (
    <Drawer open side="right" title={`Chi tiết ${node.name}`} onClose={() => go(null)}>
      <header className="flex items-center gap-2 border-b border-slate-200 px-4 py-3 dark:border-slate-800">
        <TypeBadge type={node.type} />
        <nav className="min-w-0 flex-1 truncate text-xs text-slate-500">
          {pathTo(items, node.id)
            .slice(0, -1)
            .map((p) => (
              <span key={p.id}>
                <button type="button" className="cursor-pointer hover:underline" onClick={() => go(p.id)}>
                  {p.name}
                </button>
                {' / '}
              </span>
            ))}
        </nav>
        <Button variant="icon" size="sm" aria-label="Đóng" onClick={() => go(null)}>
          <X className="size-5" />
        </Button>
      </header>

      <div className="flex-1 space-y-4 overflow-y-auto p-4">
        <div>
          <span id="item-key-label" className="mb-1 block text-xs font-medium text-slate-500">
            Key
          </span>
          {/* Bấm một lần là bôi chọn cả key để sao chép. Không dùng <output>: nó là vùng thông báo. */}
          <div role="group" aria-labelledby="item-key-label" className="font-mono text-sm break-all select-all">
            {fullKey(items, node.id)}
          </div>
        </div>

        <label className="block">
          <span className="mb-1 block text-xs font-medium text-slate-500">Tên</span>
          <input
            className="field w-full text-base font-medium"
            value={draft?.name ?? node.name}
            maxLength={MAX_NAME_LENGTH}
            onChange={(e) => edit(node.id, 'name', e.target.value)}
          />
        </label>

        <div>
          <span className="mb-1 block text-xs font-medium text-slate-500">Trạng thái</span>
          <div className="flex flex-wrap items-center gap-2">
            {/* key: đổi mục thì bỏ hộp xác nhận đang mở. */}
            <StatusField key={node.id} node={node} />
            <Button
              size="sm"
              aria-pressed={node.urgentShown}
              aria-describedby={closed ? 'urgent-locked' : undefined}
              disabled={closed}
              className={node.urgentShown ? 'flag-urgent border-(--st-border)! bg-(--st-bg)! text-(--st-text)!' : ''}
              iconStart={<Flame className="size-4" />}
              onClick={() => setUrgent(node.id, !node.urgentShown)}
            >
              Urgent
            </Button>
            {node.urgentCount > 0 && <UrgentFlag node={{ ...node, urgentShown: false }} />}
          </div>
          {closed && (
            <p id="urgent-locked" className="mt-1 text-xs text-muted">
              Không bật tắt được khi mục đã Done hoặc Cancelled
            </p>
          )}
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
          {isParent && !noProgress && ` · ${node.doneLeaves}/${node.totalLeaves} mục cuối nhánh đã xong`}
          {noProgress && ' · Không có mục nào để tính tiến độ'}
          {isParent && ' · ngày kết thúc và trạng thái tính từ cấp con'}
        </p>

        <label className="block">
          <span className="mb-1 block text-xs font-medium text-slate-500">Mô tả</span>
          <textarea
            className="field min-h-28 w-full"
            placeholder={`Ghi chú cho ${TYPE_LABEL[node.type].toLowerCase()} này…`}
            value={draft?.description ?? node.description}
            maxLength={MAX_DESCRIPTION_LENGTH}
            onChange={(e) => edit(node.id, 'description', e.target.value)}
          />
        </label>

        {/* Tên, mô tả chỉ lưu khi bấm Save; các trường khác tự lưu. */}
        <div className="flex flex-wrap items-center justify-end gap-2">
          {draft?.failed && !saving && (
            <>
              <span role="alert" className="text-sm font-semibold text-danger">
                Chưa lưu được
              </span>
              <Button size="sm" onClick={() => void saveText()}>
                Thử lại
              </Button>
            </>
          )}
          <Button size="sm" variant="primary" disabled={!dirty} loading={saving} onClick={() => void saveText()}>
            Save
          </Button>
        </div>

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
                      className={`flex w-full cursor-pointer items-center gap-2 px-3 py-2 text-left text-sm hover:bg-slate-50 dark:hover:bg-slate-800 ${rowTone(child).row}`}
                      onClick={() => go(id)}
                    >
                      <StatusIcon status={child.status} />
                      <span className={`min-w-0 flex-1 truncate ${rowTone(child).name}`}>{child.name}</span>
                      <UrgentFlag node={child} compact />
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
      {undo && <UndoBar key={undo.id} undo={undo} />}
      {leaving && (
        <Dialog
          open
          onClose={() => setLeaving(null)}
          title="Lưu thay đổi?"
          description="Tên hoặc mô tả đã sửa nhưng chưa lưu."
          actions={[
            { label: 'Ở lại', autoFocus: true },
            {
              label: 'Bỏ',
              variant: 'danger',
              onClick: () => {
                discard(node.id);
                leaving();
              },
            },
            {
              label: 'Lưu',
              variant: 'primary',
              // Lưu không được thì ở lại để thấy lỗi và chữ đã gõ.
              onClick: () => void saveText().then((saved) => saved && leaving()),
            },
          ]}
        />
      )}
    </Drawer>
  );
}
