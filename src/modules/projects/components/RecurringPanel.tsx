import { RotateCcw, Save, Trash2, X } from '../../../shared/ui/icons';
import { useEffect, useState } from 'react';
import { formatDate, todayIso } from '../../../shared/lib/dates';
import { floatMessage } from '../../../shared/lib/floatMessage';
import { useLeaveGuard } from '../../../shared/lib/leaveGuard';
import { useNotice } from '../../../shared/lib/notice';
import { Button } from '../../../shared/ui/Button';
import { DateInput } from '../../../shared/ui/DateInput';
import { Dialog } from '../../../shared/ui/Dialog';
import { SidePanel } from '../../../shared/ui/SidePanel';
import { SegmentedControl } from '../../../shared/ui/SegmentedControl';
import { MAX_ASSIGNEE_LENGTH, MAX_DESCRIPTION_LENGTH, MAX_NAME_LENGTH } from '../domain/changes';
import {
  defaultRule,
  MAX_ABBR_LENGTH,
  nextOccurrences,
  occurrenceState,
  occursOn,
  ruleProblem,
  scheduleProblem,
  type OccurrenceState,
  type RecurringTask,
} from '../domain/recurrence';
import { assignableItems } from '../domain/recurringScope';
import { STATUS_LABEL, STATUSES, type Status } from '../domain/types';
import { useData } from '../store/data';
import { markKey, useRecurring } from '../store/recurring';
import { useRole } from '../store/rights';
import { newId } from '../store/newId';
import { RecurrenceField } from './RecurrenceField';

/** Nút ở thanh dưới: cùng kích thước như bảng chi tiết của mục. */
const BAR_BUTTON = 'w-24';
const LABEL = 'mb-1 block text-xs font-medium text-muted';
const PREVIEW_COUNT = 3;
const STATE_TEXT: Record<OccurrenceState, string> = {
  done: 'Đã làm',
  missed: 'Bỏ lỡ: chưa làm',
  today: 'Hôm nay, chưa làm',
  future: 'Chưa đến ngày',
};

const blank = (id: string, today: string, itemId: string | null): RecurringTask => ({
  id,
  itemId,
  name: '',
  abbr: '',
  status: 'todo',
  assignee: '',
  description: '',
  start: today,
  end: null,
  rule: defaultRule(today),
});

/** Cắt khoảng trắng đầu cuối của các trường chữ ngắn; đây là bản được lưu. */
const cleaned = (task: RecurringTask): RecurringTask => ({
  ...task,
  name: task.name.trim(),
  abbr: task.abbr.trim(),
  assignee: task.assignee.trim(),
});

/** Hai bản có cùng nội dung không (thứ tự khóa cố định). */
const same = (a: RecurringTask, b: RecurringTask) => JSON.stringify(cleaned(a)) === JSON.stringify(cleaned(b));

interface Props {
  /** Việc đang xem; rỗng là tạo mới. */
  taskId: string | null;
  /** Ngày của lần xuất hiện vừa bấm (nếu mở từ badge). */
  date: string | null;
  /** Mục gán điền sẵn cho việc mới; rỗng là người dùng tự chọn. */
  defaultItemId?: string;
  onClose: () => void;
}

/** Panel chi tiết của việc lặp lại: tạo, sửa, xóa và đánh dấu từng lần xuất hiện. */
export function RecurringPanel({ taskId, date, defaultItemId = '', onClose }: Props) {
  const stored = useRecurring((s) => (taskId ? s.tasks[taskId] : undefined));
  const marks = useRecurring((s) => s.marks);
  const { save, remove, setMark } = useRecurring.getState();
  const showNotice = useNotice((s) => s.show);
  const readOnly = useRole() === 'viewer';
  const today = todayIso();
  // Mã của việc mới giữ nguyên qua các lần thử lưu: gửi lại không tạo trùng.
  const [freshId] = useState(newId);
  const initial = stored ?? blank(freshId, today, defaultItemId || null);
  const items = useData((s) => s.items);
  const [draft, setDraft] = useState<RecurringTask>(initial);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  /** Đang hỏi về chữ chưa lưu; `then` là việc làm tiếp sau khi đóng. */
  const [leaving, setLeaving] = useState<{ then?: () => void } | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [markError, setMarkError] = useState<string | null>(null);
  const [marking, setMarking] = useState(false);

  // Mở việc khác, đổi view hay phạm vi khi đang sửa dở: hỏi trước.
  useLeaveGuard((next) => {
    if (same(draft, initial)) return false;
    setLeaving({ then: next });
    return true;
  });

  // Việc đã không còn (xóa ở nơi khác): đóng panel.
  const missing = !!taskId && !stored;
  useEffect(() => {
    if (missing) onClose();
  }, [missing, onClose]);
  if (missing) return null;

  const dirty = !same(draft, initial);
  const clean = cleaned(draft);
  const problem = ruleProblem(clean);
  // Việc mới phải chọn mục gán; việc cũ chưa gán thì vẫn sửa được.
  const unplaced = !stored && draft.itemId === null;
  const blocked = problem !== null || unplaced;
  const choices = assignableItems(items);
  // Mục đang gán vẫn phải chọn được dù là Space khung.
  const current = initial.itemId && Object.hasOwn(items, initial.itemId) ? items[initial.itemId] : null;
  if (current && !choices.some((item) => item.id === current.id)) choices.unshift(current);
  const choiceName = (item: (typeof choices)[number]) =>
    item.type === 'project' && item.parentId ? `${items[item.parentId]?.name ?? ''} / ${item.name}` : item.name;
  const edit = (patch: Partial<RecurringTask>) => setDraft((current) => ({ ...current, ...patch }));

  /** Đổi ngày bắt đầu: thứ và tuần thứ mấy đi theo, trừ khi người dùng đã chọn khác với mặc định của ngày cũ. */
  const changeStart = (start: string) =>
    setDraft((current) => {
      const before = defaultRule(current.start);
      const after = defaultRule(start);
      const customized = current.rule.weekday !== before.weekday || current.rule.nth !== before.nth;
      const rule = customized ? current.rule : { ...current.rule, weekday: after.weekday, nth: after.nth };
      return { ...current, start, rule };
    });

  // Xem trước chỉ cần chu kỳ và ngày hợp lệ, chưa cần đủ tên và viết tắt.
  const upcoming =
    scheduleProblem(clean) === null
      ? nextOccurrences(clean, clean.start > today ? clean.start : today, PREVIEW_COUNT, today)
      : null;

  const submit = async (then?: () => void) => {
    setSaving(true);
    setError(null);
    const result = await save(clean);
    setSaving(false);
    if (!result.ok) return setError(result.error);
    showNotice(stored ? `Đã lưu “${clean.name}”` : `Đã thêm công việc lặp lại “${clean.name}”`);
    onClose();
    then?.();
    return undefined;
  };
  const go = () => (dirty ? setLeaving({}) : onClose());
  const erase = async () => {
    setDeleting(false);
    const result = await remove(draft.id);
    if (!result.ok) return setError(result.error);
    // Việc không còn trong store nên panel tự đóng.
    floatMessage.show({ content: `Đã xóa “${draft.name}”`, highlight: 'success', timeout: 5 });
    return undefined;
  };

  const occurrence = stored && date && occursOn(stored, date, today) ? date : null;
  const marked = !!(stored && occurrence && marks[markKey(stored.id, occurrence)]);
  const state = occurrence ? occurrenceState(occurrence, marked, today) : null;
  const toggleMark = async () => {
    if (!stored || !occurrence) return;
    setMarking(true);
    setMarkError(null);
    const result = await setMark(stored.id, occurrence, !marked);
    setMarking(false);
    if (!result.ok) setMarkError(result.error);
  };

  const title = stored ? 'Chi tiết công việc lặp lại' : 'Thêm công việc lặp lại';

  return (
    <SidePanel title={title} onClose={go}>
      <header className="flex shrink-0 items-center gap-2 border-b border-line bg-bar px-4 py-3">
        <h2 className="min-w-0 flex-1 truncate text-sm font-semibold">{title}</h2>
        <Button variant="icon" size="sm" className="hover:bg-surface!" aria-label="Đóng" onClick={go}>
          <X className="size-5" aria-hidden />
        </Button>
      </header>

      <div className="flex-1 space-y-4 overflow-y-auto p-4">
        {stored && occurrence && state && (
          <div role="group" aria-label={`Lần ngày ${formatDate(occurrence)}`} className="rounded-lg border border-line bg-hover p-3">
            <p className="text-xs font-medium text-muted">Lần ngày {formatDate(occurrence)}</p>
            <div className="mt-1 flex flex-wrap items-center gap-2">
              <span className="text-sm font-semibold">{STATE_TEXT[state]}</span>
              <Button
                size="sm"
                className="ml-auto"
                disabled={readOnly || (state === 'future' && !marked) || marking}
                loading={marking}
                onClick={() => void toggleMark()}
              >
                {marked ? 'Bỏ đánh dấu' : 'Đánh dấu đã làm'}
              </Button>
            </div>
            {markError && (
              <p role="alert" className="mt-1 text-xs text-danger dark:text-red-300">
                {markError}
              </p>
            )}
          </div>
        )}

        <fieldset disabled={readOnly} className="min-w-0 space-y-4">
        <label className="block">
          <span className={`${LABEL} required`}>Tên</span>
          <input
            className="field w-full text-base font-medium"
            aria-required
            required
            maxLength={MAX_NAME_LENGTH}
            value={draft.name}
            onChange={(event) => edit({ name: event.target.value })}
          />
        </label>
        <div>
          <label className="block">
            <span className={`${LABEL} required`}>Viết tắt</span>
            <input
              className="field w-32 font-mono"
              aria-required
              required
              aria-describedby="abbr-help"
              maxLength={MAX_ABBR_LENGTH}
              value={draft.abbr}
              onChange={(event) => edit({ abbr: event.target.value })}
            />
          </label>
          <span id="abbr-help" className="mt-1 block text-xs text-muted">
            Hiện trên badge ở Lịch, tối đa {MAX_ABBR_LENGTH} ký tự.
          </span>
        </div>

        <div>
          <span className={LABEL}>Trạng thái</span>
          <SegmentedControl<Status>
            label="Trạng thái"
            value={draft.status}
            options={STATUSES.map((value) => ({ value, label: STATUS_LABEL[value] }))}
            onChange={(status) => edit({ status })}
          />
        </div>

        <div>
          <label className="block">
            <span className={stored ? LABEL : `${LABEL} required`}>Gán cho</span>
            <select
              className="field w-full"
              aria-required={!stored}
              value={draft.itemId ?? ''}
              onChange={(event) => edit({ itemId: event.target.value || null })}
            >
              {initial.itemId === null && <option value="">{stored ? 'Chưa gán' : 'Chọn Space hoặc Project'}</option>}
              {choices.map((item) => (
                <option key={item.id} value={item.id}>
                  {choiceName(item)}
                </option>
              ))}
            </select>
          </label>
          <span className="mt-1 block text-xs text-muted">
            {!stored && choices.length === 0
              ? 'Bạn chưa được cấp Space hoặc Project nào để gán.'
              : 'Việc của Space hiện ở cả các Project bên trong; việc của Project chỉ hiện khi chọn Project đó.'}
          </span>
        </div>

        <label className="block">
          <span className={LABEL}>Người phụ trách</span>
          <input
            className="field w-full"
            maxLength={MAX_ASSIGNEE_LENGTH}
            value={draft.assignee}
            onChange={(event) => edit({ assignee: event.target.value })}
          />
        </label>

        <RecurrenceField value={draft.rule} start={draft.start} onChange={(rule) => edit({ rule })} />

        <div className="grid grid-cols-2 gap-3">
          <label className="block">
            <span className={`${LABEL} required`}>Ngày bắt đầu</span>
            <DateInput className="field w-full" value={draft.start} onCommit={changeStart} />
          </label>
          <div>
            <label className="block">
              <span className={LABEL}>Ngày kết thúc</span>
              <DateInput
                className="field w-full"
                allowEmpty
                min={draft.start}
                value={draft.end ?? ''}
                onCommit={(end) => edit({ end: end === '' ? null : end })}
              />
            </label>
            {draft.end !== null && (
              <button
                type="button"
                className="mt-1 cursor-pointer text-xs text-link hover:underline"
                onClick={() => edit({ end: null })}
              >
                Bỏ ngày kết thúc
              </button>
            )}
          </div>
        </div>

        {upcoming && (
          <p data-testid="recurrence-preview" className="text-sm text-secondary">
            {upcoming.length > 0 ? `Các lần tới: ${upcoming.map(formatDate).join(', ')}` : 'Không còn lần tới nào.'}
          </p>
        )}
        {problem && dirty && <p className="text-sm text-danger dark:text-red-300">{problem}</p>}

        <label className="block">
          <span className={LABEL}>Mô tả</span>
          <input
            type="text"
            className="field w-full"
            maxLength={MAX_DESCRIPTION_LENGTH}
            value={draft.description}
            onChange={(event) => edit({ description: event.target.value })}
          />
        </label>
        </fieldset>
      </div>

      {!readOnly && (
      <div className="flex shrink-0 flex-wrap items-center gap-2 border-t border-line bg-bar px-4 py-2">
        <Button
          size="sm"
          variant="primary"
          className={BAR_BUTTON}
          icon={<Save className="size-4" />}
          disabled={!dirty || blocked}
          loading={saving}
          onClick={() => void submit()}
        >
          Lưu
        </Button>
        <Button
          size="sm"
          className={BAR_BUTTON}
          icon={<RotateCcw className="size-4" />}
          disabled={!dirty || saving}
          onClick={() => {
            setDraft(initial);
            setError(null);
          }}
        >
          Hoàn lại
        </Button>
        {error && (
          <span role="alert" className="text-sm font-semibold text-danger dark:text-red-300">
            {error}
          </span>
        )}
        {stored && (
          <Button
            size="sm"
            variant="danger"
            className={`${BAR_BUTTON} ml-auto`}
            icon={<Trash2 className="size-4" />}
            onClick={() => setDeleting(true)}
          >
            Xóa
          </Button>
        )}
      </div>
      )}

      {deleting && (
        <Dialog
          open
          onClose={() => setDeleting(false)}
          title={`Xóa “${draft.name}”?`}
          description="Việc lặp lại này và mọi dấu đã làm của nó sẽ bị xóa hẳn, không hoàn tác được."
          actions={[
            { label: 'Hủy', autoFocus: true },
            { label: 'Xóa', variant: 'danger', onClick: () => void erase() },
          ]}
        />
      )}
      {leaving && (
        <Dialog
          open
          onClose={() => setLeaving(null)}
          title="Lưu thay đổi?"
          description="Công việc lặp lại đã sửa nhưng chưa lưu."
          actions={[
            { label: 'Ở lại', autoFocus: true },
            {
              label: 'Bỏ',
              variant: 'danger',
              onClick: () => {
                onClose();
                leaving.then?.();
              },
            },
            {
              label: 'Lưu',
              variant: 'primary',
              closeOnClick: false,
              disabled: blocked,
              onClick: () => {
                setLeaving(null);
                void submit(leaving.then);
              },
            },
          ]}
        />
      )}
    </SidePanel>
  );
}
