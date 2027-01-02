import { Flame, RefreshCw, RotateCcw, Save, Trash2, X } from '../../../shared/ui/icons';
import { useEffect, useRef, useState } from 'react';
import { dayCount, formatDate } from '../../../shared/lib/dates';
import { useLeaveGuard } from '../../../shared/lib/leaveGuard';
import { useNotice } from '../../../shared/lib/notice';
import { Button } from '../../../shared/ui/Button';
import { DateInput } from '../../../shared/ui/DateInput';
import { Dialog } from '../../../shared/ui/Dialog';
import { SidePanel } from '../../../shared/ui/SidePanel';
import { MAX_ASSIGNEE_LENGTH, MAX_DESCRIPTION_LENGTH, MAX_NAME_LENGTH } from '../domain/changes';
import { fullKey } from '../domain/identity';
import { isLastSpace } from '../domain/remove';
import { MAX_DURATION, pathTo, progressPercent, subtreeIds, type Tree } from '../domain/tree';
import { isClosed, TYPE_LABEL } from '../domain/types';
import { useData } from '../store/data';
import { useLock } from '../store/useLock';
import { changedText, hasBlankName, useDrafts } from '../store/drafts';
import { useProjectRoute } from '../routing';
import { useRightsOf } from '../store/rights';
import { oneLine, rowTone, StatusIcon, TypeBadge, UrgentFlag } from './common';
import { NumberInput } from './NumberInput';
import { StatusField } from './StatusField';
import { CheckInSummary } from './CheckInSummary';
import { DependencyLinks } from './DependencyLinks';
import { Remaining } from './Remaining';
import { TodayButton } from './TodayButton';
import { UndoBar } from './UndoBar';

/** Nút ở thanh dưới: cùng kích thước và kiểu, chỉ khác màu. */
const BAR_BUTTON = 'w-24';

export function DetailPanel({ tree }: { tree: Tree }) {
  const { view, itemId, openDetail } = useProjectRoute();
  const lockId = useLock();
  const { setDates, setStart, setDuration, setProgress, setUrgent, remove, removeLater, items, undo } = useData();
  const node = itemId ? tree.byId[itemId] : undefined;
  const rightsOfItem = useRightsOf();
  const { drafts, edit, discard, save } = useDrafts();
  /** Việc đang chờ người dùng quyết định về chữ chưa lưu. */
  const [leaving, setLeaving] = useState<(() => void) | null>(null);
  const [saving, setSaving] = useState(false);
  /** Mã mục đang hỏi xác nhận xóa. */
  const [deleting, setDeleting] = useState<string | null>(null);
  const showNotice = useNotice((s) => s.show);
  /** Giá trị mới nhất, dùng sau khi chờ database; `null` khi bảng đã rời màn hình. */
  const latest = useRef<{ itemId: string | null; openDetail: (id: string | null) => void } | null>(null);
  useEffect(() => {
    latest.current = { itemId, openDetail };
    return () => {
      latest.current = null;
    };
  });
  // Đóng bảng, sang mục khác, đổi phạm vi hay view: còn chữ chưa lưu thì hỏi trước.
  useLeaveGuard((next) => {
    if (!node) return false;
    const pending = changedText(useDrafts.getState().drafts[node.id], node);
    if (!Object.keys(pending).length) return false;
    setLeaving(() => next);
    return true;
  });

  if (!node) return null;
  // Đang khóa thì đường dẫn bắt đầu từ node khóa (Lịch không áp dụng khóa).
  const ancestors = pathTo(items, node.id).slice(0, -1);
  const from = view === 'recurring' ? 0 : Math.max(0, ancestors.findIndex((p) => p.id === lockId));
  const rights = rightsOfItem(node.id);
  const isParent = node.childIds.length > 0;
  const closed = isClosed(node.status);
  const percent = progressPercent(node);
  const noProgress = percent === null;
  const draft = drafts[node.id];
  const changed = changedText(draft, node);
  const dirty = Object.keys(changed).length > 0;
  const blankName = hasBlankName(changed);

  /** Lưu tên, Assignee, mô tả; `true` khi database đã nhận và không còn chữ gõ thêm. */
  const saveText = async () => {
    const id = node.id;
    setSaving(true);
    const saved = await save(id);
    setSaving(false);
    if (!saved || useDrafts.getState().drafts[id]) return false;
    showNotice(`Đã cập nhật “${useData.getState().items[id]?.name}”`);
    return true;
  };
  /** Lưu xong thì đóng bảng, trừ khi người dùng đã sang mục khác. */
  const saveAndClose = async () => {
    const id = node.id;
    if ((await saveText()) && latest.current?.itemId === id) latest.current.openDetail(null);
  };
  const lastSpace = isLastSpace(items, node.id);
  const below = isParent ? subtreeIds(tree, node.id).length - 1 : 0;
  /** Xóa mục cùng bản nháp của nó; bảng tự đóng vì mục không còn. */
  const erase = (action: (id: string) => void) => {
    subtreeIds(tree, node.id).forEach(discard);
    setDeleting(null);
    action(node.id);
  };

  return (
    <SidePanel title={`Chi tiết ${node.name}`} onClose={() => openDetail(null)}>
      <header className="flex shrink-0 items-center gap-2 border-b border-line bg-bar px-4 py-3">
        <TypeBadge type={node.type} />
        <nav className="min-w-0 flex-1 truncate text-xs text-secondary">
          {ancestors.slice(from).map((p) => (
            <span key={p.id}>
              <button type="button" className="cursor-pointer hover:underline" onClick={() => openDetail(p.id)}>
                {p.name}
              </button>
              {' / '}
            </span>
          ))}
        </nav>
        <Button variant="icon" size="sm" className="hover:bg-surface!" aria-label="Đóng" onClick={() => openDetail(null)}>
          <X className="size-5" />
        </Button>
      </header>

      <div className="flex-1 space-y-4 overflow-y-auto p-4">
        <div>
          <span id="item-key-label" className="mb-1 block text-xs font-medium text-muted">
            Key
          </span>
          {/* Bấm một lần là bôi chọn cả key để sao chép. Không dùng <output>: nó là vùng thông báo. */}
          <div role="group" aria-labelledby="item-key-label" className="font-mono text-sm break-all select-all">
            {fullKey(items, node.id)}
          </div>
        </div>

        {!rights.edit && (
          // Ô nhập bị khóa, riêng Today là việc của từng người nên vẫn bấm được.
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs text-muted">Bạn chỉ có quyền xem mục này.</p>
            <TodayButton id={node.id} />
          </div>
        )}
        {/* Khóa cả nhóm ô nhập một chỗ; danh sách Mục con nằm ngoài để vẫn bấm xem được. */}
        <fieldset disabled={!rights.edit} className="min-w-0 space-y-4">
        <div>
          <label className="block">
            <span className="required mb-1 block text-xs font-medium text-muted">Tên</span>
            <input
              className="field w-full text-base font-medium"
              aria-required
              aria-invalid={blankName}
              aria-describedby={blankName ? 'name-blank' : undefined}
              value={draft?.name ?? node.name}
              maxLength={MAX_NAME_LENGTH}
              onChange={(e) => edit(node.id, 'name', e.target.value)}
            />
          </label>
          {blankName && (
            <span id="name-blank" className="mt-1 block text-xs text-danger dark:text-red-300">
              Tên không được để trống.
            </span>
          )}
        </div>

        <label className="block">
          <span className="mb-1 block text-xs font-medium text-muted">Người phụ trách</span>
          <input
            className="field w-full"
            value={draft?.assignee ?? node.assignee ?? ''}
            maxLength={MAX_ASSIGNEE_LENGTH}
            onChange={(e) => edit(node.id, 'assignee', e.target.value)}
          />
        </label>

        <div>
          <span className="mb-1 block text-xs font-medium text-muted">Trạng thái</span>
          <div className="flex flex-wrap items-center gap-2">
            {/* key: đổi mục thì bỏ hộp xác nhận đang mở. */}
            <StatusField key={node.id} node={node} />
            <Button
              size="sm"
              aria-pressed={node.urgentShown}
              aria-describedby={closed ? 'urgent-locked' : undefined}
              disabled={closed}
              className={node.urgentShown ? 'flag-urgent border-(--st-border)! bg-(--st-bg)! text-(--st-text)!' : ''}
              icon={<Flame className="size-4" />}
              onClick={() => setUrgent(node.id, !node.urgentShown)}
            >
              Gấp
            </Button>
            {rights.edit && <TodayButton id={node.id} />}
            {node.urgentCount > 0 && <UrgentFlag node={{ ...node, urgentShown: false }} />}
          </div>
          {closed && (
            <p id="urgent-locked" className="mt-1 text-xs text-muted">
              Không bật tắt được khi mục đã Done hoặc Cancelled
            </p>
          )}
        </div>

        <DependencyLinks node={node} />

        <div className="grid grid-cols-2 gap-3">
          <label className="block">
            <span className="mb-1 block text-xs font-medium text-muted">Bắt đầu</span>
            <DateInput
              key={node.id}
              className="field w-full"
              value={node.start ?? ''}
              // Ngày của mục cha tính từ cấp con: không xóa, và thiếu ngày thì không có gì để co giãn.
              allowEmpty={!isParent}
              disabled={isParent && !node.start}
              onCommit={(value) => setStart(node.id, value)}
            />
          </label>
          <label className="block">
            <span className="mb-1 block text-xs font-medium text-muted">Kết thúc</span>
            <DateInput
              key={node.id}
              className="field w-full"
              value={node.end ?? ''}
              min={node.start}
              allowEmpty={!isParent}
              disabled={isParent && !(node.start && node.end)}
              onCommit={(value) => setDates(node.id, node.start, value || undefined)}
            />
          </label>
          <label className="block">
            <span className="mb-1 block text-xs font-medium text-muted">Số ngày</span>
            <NumberInput
              key={node.id}
              className="field w-full"
              min={1}
              max={MAX_DURATION}
              value={dayCount(node.start, node.end)}
              disabled={!node.start || (isParent && !node.end)}
              onCommit={(days) => setDuration(node.id, days)}
            />
          </label>
          <label className="block">
            <span className="mb-1 block text-xs font-medium text-muted">% hoàn thành</span>
            {!isParent && node.status !== 'cancelled' && percent !== null ? (
              <NumberInput
                key={node.id}
                className="field w-full"
                min={0}
                max={100}
                value={percent}
                onCommit={(value) => setProgress(node.id, value)}
              />
            ) : (
              // Mục cha tính từ cấp con; mục Cancelled không sửa được.
              <input key={`${node.id}-khoa`} className="field w-full" value={percent ?? '—'} readOnly disabled />
            )}
          </label>
        </div>
        <Remaining node={node} />
        {(isParent || noProgress) && (
          <p className="text-sm text-muted">
            {isParent && !noProgress && `${node.doneLeaves}/${node.totalLeaves} mục cuối nhánh đã xong. `}
            {noProgress && 'Không có mục nào để tính tiến độ. '}
            {isParent && rights.edit && 'Ngày và trạng thái tính từ cấp con; sửa ngày sẽ co giãn cấp con.'}
          </p>
        )}

        <label className="block">
          <span className="mb-1 block text-xs font-medium text-muted">Mô tả</span>
          <textarea
            className="field field-sizing-content w-full resize-none"
            rows={2}
            placeholder={`Ghi chú cho ${TYPE_LABEL[node.type].toLowerCase()} này…`}
            value={draft?.description ?? node.description}
            maxLength={MAX_DESCRIPTION_LENGTH}
            onChange={(e) => edit(node.id, 'description', oneLine(e.target.value))}
            onKeyDown={(e) => {
              // Dữ liệu một dòng.
              if (e.key === 'Enter' && !e.nativeEvent.isComposing) e.preventDefault();
            }}
          />
        </label>

        </fieldset>

        <CheckInSummary key={node.id} node={node} />

        {isParent && (
          <div>
            <span className="mb-1 block text-xs font-medium text-muted">Mục con ({node.childIds.length})</span>
            <ul className="divide-y divide-line rounded-md border border-line">
              {node.childIds.map((id) => {
                const child = tree.byId[id];
                return (
                  <li key={id}>
                    <button
                      type="button"
                      className={`flex w-full cursor-pointer items-center gap-2 px-3 py-2 text-left text-sm hover:bg-hover ${rowTone(child).row}`}
                      onClick={() => openDetail(id)}
                    >
                      <StatusIcon status={child.status} />
                      <span className={`min-w-0 flex-1 truncate ${rowTone(child).name}`}>{child.name}</span>
                      <UrgentFlag node={child} compact />
                      <span className="shrink-0 text-xs text-muted">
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
      {/* Tên, Assignee, mô tả chỉ lưu khi bấm Save; các trường khác tự lưu. */}
      {(rights.edit || rights.remove) && (
      <div className="flex shrink-0 flex-wrap items-center gap-1.5 border-t border-line bg-bar px-2 py-2">
        {rights.edit && (
        <>
        <Button
          size="sm"
          variant="primary"
          className={BAR_BUTTON}
          icon={<Save className="size-4" />}
          disabled={!dirty || blankName}
          loading={saving}
          onClick={() => void saveAndClose()}
        >
          Lưu
        </Button>
        <Button
          size="sm"
          className={BAR_BUTTON}
          icon={<RotateCcw className="size-4" />}
          disabled={!dirty || saving}
          onClick={() => discard(node.id)}
        >
          Hoàn lại
        </Button>
        {draft?.failed && !saving && (
          <>
            <span role="alert" className="text-sm font-semibold text-danger dark:text-red-300">
              Chưa lưu được
            </span>
            <Button
              size="sm"
              className={BAR_BUTTON}
              icon={<RefreshCw className="size-4" />}
              onClick={() => void saveAndClose()}
            >
              Thử lại
            </Button>
          </>
        )}
        </>
        )}
        {rights.remove && (
        <>
        {lastSpace && <span className="ml-auto text-xs text-muted">Không xóa được Space cuối cùng.</span>}
        <Button
          size="sm"
          variant="danger"
          className={lastSpace ? BAR_BUTTON : `${BAR_BUTTON} ml-auto`}
          disabled={lastSpace}
          icon={<Trash2 className="size-4" />}
          // Subtask hoàn tác được nên không hỏi trước.
          onClick={() => (node.type === 'subtask' ? erase(removeLater) : setDeleting(node.id))}
        >
          Xóa
        </Button>
        </>
        )}
      </div>
      )}
      {undo && <UndoBar key={undo.id} undo={undo} />}
      {deleting === node.id && (
        <Dialog
          open
          onClose={() => setDeleting(null)}
          title={`Xóa “${node.name}”?`}
          description={`${TYPE_LABEL[node.type]} này${below ? ` và ${below} mục cấp dưới` : ''} sẽ bị xóa hẳn, không hoàn tác được.${
            node.type === 'space' || node.type === 'project'
              ? ' Việc lặp lại gán vào đây hoặc cấp dưới (của mọi người) cũng bị xóa.'
              : ''
          }`}
          actions={[
            { label: 'Hủy', autoFocus: true },
            { label: 'Xóa', variant: 'danger', onClick: () => erase(remove) },
          ]}
        />
      )}
      {leaving && (
        <Dialog
          open
          onClose={() => setLeaving(null)}
          title="Lưu thay đổi?"
          description="Thông tin đã sửa nhưng chưa lưu."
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
    </SidePanel>
  );
}
