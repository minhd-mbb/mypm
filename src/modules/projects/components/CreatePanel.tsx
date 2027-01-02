import { Flame, X } from '../../../shared/ui/icons';
import { useEffect, useRef, useState, useId } from 'react';
import { addDays, dayCount, todayIso } from '../../../shared/lib/dates';
import { useLeaveGuard } from '../../../shared/lib/leaveGuard';
import { useNotice } from '../../../shared/lib/notice';
import { Button } from '../../../shared/ui/Button';
import { DateInput } from '../../../shared/ui/DateInput';
import { Dialog } from '../../../shared/ui/Dialog';
import { SidePanel } from '../../../shared/ui/SidePanel';
import { SegmentedControl } from '../../../shared/ui/SegmentedControl';
import { canBulk, parseBulk } from '../domain/bulk';
import { MAX_DESCRIPTION_LENGTH, MAX_NAME_LENGTH } from '../domain/changes';
import { CODE_MAX, cleanCode, isValidCode, type CodeType } from '../domain/identity';
import { childTypeOf } from '../domain/remove';
import { MAX_DURATION, type Tree } from '../domain/tree';
import { isClosed, STATUS_LABEL, STATUSES, TYPE_LABEL, type Computed, type Status } from '../domain/types';
import { useProjectRoute } from '../routing';
import { useData } from '../store/data';
import { useCreateDrafts, type CreateDraft } from '../store/drafts';
import { newId } from '../store/newId';
import { useRightsOf, useRole } from '../store/rights';
import { useProjectsUi } from '../store/ui';
import { ROOT_PARENT } from '../url';
import { BulkReview } from './BulkReview';
import { oneLine } from './common';
import { NumberInput } from './NumberInput';

/** Mục mới để trống hai ngày. */
const defaults = (): CreateDraft => ({
  code: '',
  name: '',
  description: '',
  start: '',
  end: '',
  status: 'todo',
  urgent: false,
  bulk: '',
});

const LABEL = 'mb-1 block text-xs font-medium text-muted';
const EXAMPLE = 'Phân tích, 05/10, 3\n-Khảo sát\n--Phỏng vấn, 05/10, 06/10\n-Viết tài liệu, , 15/10';

type Mode = 'one' | 'many';

export function CreatePanel({ tree }: { tree: Tree }) {
  const { newParentId } = useProjectRoute();
  const parent = newParentId && newParentId !== ROOT_PARENT ? tree.byId[newParentId] : null;
  const rights = useRightsOf();
  const role = useRole();
  if (!newParentId || parent === undefined) return null;
  // Địa chỉ gõ tay cũng không mở được bảng thêm mục không có quyền.
  if (parent ? !rights(parent.id).add : role !== 'superadmin') return null;
  // key: sang cha khác thì bỏ lỗi và hộp xác nhận đang mở.
  return <Form key={newParentId} parent={parent} />;
}

/** `parent` là `null` khi thêm Space. */
function Form({ parent }: { parent: Computed | null }) {
  const { view, openCreate, showScope } = useProjectRoute();
  const create = useData((s) => s.create);
  const createMany = useData((s) => s.createMany);
  const items = useData((s) => s.items);
  const setExpanded = useProjectsUi((s) => s.setExpanded);
  const { drafts, edit, discard } = useCreateDrafts();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  /** Đang hỏi về chữ chưa lưu; `then` là việc làm tiếp khi người dùng đang rời đi chỗ khác. */
  const [leaving, setLeaving] = useState<{ then?: () => void } | null>(null);
  const [reviewing, setReviewing] = useState(false);
  // Gửi lại sau lỗi dùng đúng mã cũ, nên database không tạo trùng nếu lần trước thật ra đã nhận.
  const singleId = useRef<string | null>(null);
  const batchIds = useRef<{ text: string; ids: string[] } | null>(null);
  const showNotice = useNotice((s) => s.show);
  /** Bảng đã bị đóng trong lúc chờ database thì không điều hướng nữa. */
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  const key = parent?.id ?? ROOT_PARENT;
  const type = parent ? childTypeOf(parent.type)! : 'space';
  const initial = defaults();
  const values = drafts[key] ?? initial;
  const change = (patch: Partial<CreateDraft>) => edit(key, { ...values, ...patch });
  const dirty = (Object.keys(initial) as (keyof CreateDraft)[]).some((field) => values[field] !== initial[field]);

  // Bảng ghim không khóa phần còn lại: bấm sang chỗ khác khi đang gõ dở thì hỏi trước.
  useLeaveGuard((next) => {
    if (!dirty) return false;
    setLeaving({ then: next });
    return true;
  });

  const bulkAllowed = canBulk(type);
  // Mở lại bảng còn danh sách đang gõ thì vào thẳng Thêm nhiều.
  const [mode, setMode] = useState<Mode>(values.bulk ? 'many' : 'one');
  const many = bulkAllowed && mode === 'many';

  /** Cấp dùng key chữ, `null` khi cấp này đánh số. */
  const keyType: CodeType | null = type === 'space' || type === 'project' ? type : null;
  const needsKey = keyType !== null;
  const codeTaken = needsKey && Object.values(items).some((item) => item.code === values.code);
  const ready = many
    ? values.bulk.trim() !== ''
    : values.name.trim() !== '' && (!needsKey || (isValidCode(type, values.code) && !codeTaken));
  const closed = isClosed(values.status);
  const title = parent ? `Thêm ${TYPE_LABEL[type]} vào ${parent.name}` : `Thêm ${TYPE_LABEL[type]}`;

  const analysis =
    reviewing && parent
      ? parseBulk(values.bulk, { type, today: todayIso() })
      : null;

  /** Mở các nhánh để thấy mục vừa tạo. */
  const reveal = (ids: string[]) => {
    if (view !== 'recurring') setExpanded(Object.fromEntries(ids.map((id) => [`${view}:${id}`, true])));
  };

  const save = async (then?: () => void) => {
    setSaving(true);
    setError(null);
    const id = (singleId.current ??= newId());
    const result = await create({
      id,
      parentId: parent?.id ?? null,
      name: values.name.trim(),
      description: values.description,
      ...(values.start && { start: values.start }),
      ...(values.end && { end: values.end }),
      status: values.status,
      urgent: values.urgent && !closed,
      ...(needsKey ? { code: values.code } : {}),
    });
    setSaving(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    // Danh sách đang gõ dở ở Thêm nhiều được giữ lại.
    if (values.bulk.trim()) edit(key, { ...initial, bulk: values.bulk });
    else discard(key);
    showNotice(`Đã thêm ${TYPE_LABEL[type]} “${values.name.trim()}”`);
    if (parent) reveal([parent.id]);
    if (!mounted.current) return;
    if (then) then();
    else if (parent) openCreate(null);
    else showScope(id);
  };

  const saveMany = async () => {
    if (!parent || !analysis) return;
    if (batchIds.current?.text !== values.bulk) {
      batchIds.current = { text: values.bulk, ids: analysis.rows.map(newId) };
    }
    const { ids } = batchIds.current;
    const entries = analysis.rows.map((row, index) => ({
      id: ids[index],
      parent: row.parent,
      name: row.name,
      ...(row.start && { start: row.start }),
      ...(row.end && { end: row.end }),
    }));
    setSaving(true);
    setError(null);
    const result = await createMany({ parentId: parent.id, items: entries });
    setSaving(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    const withChildren = new Set(entries.map((entry) => entry.parent));
    discard(key);
    reveal([parent.id, ...entries.filter((_, index) => withChildren.has(index)).map((entry) => entry.id)]);
    showNotice(`Đã thêm ${entries.length} mục`);
    if (mounted.current) openCreate(null);
  };

  const formId = useId();
  const submit = (then?: () => void) => {
    if (!ready || saving) return;
    if (many) {
      setError(null);
      setReviewing(true);
    } else void save(then);
  };

  const close = () => {
    discard(key);
    openCreate(null);
  };
  const requestClose = () => (dirty ? setLeaving({}) : close());

  return (
    <SidePanel
      title={title}
      onClose={requestClose}
      footer={
        <div className="flex flex-wrap items-center justify-end gap-2">
          {error && !reviewing && (
            <span role="alert" className="text-sm font-semibold text-danger">
              {error}
            </span>
          )}
          <Button type="submit" form={formId} size="sm" variant="primary" disabled={!ready} loading={saving && !reviewing}>
            Lưu
          </Button>
        </div>
      }
    >
      <header className="flex items-center gap-2 border-b border-line px-4 py-3">
        <h2 className="min-w-0 flex-1 truncate text-sm font-semibold">{title}</h2>
        <Button variant="icon" size="sm" aria-label="Đóng" onClick={requestClose}>
          <X className="size-5" />
        </Button>
      </header>

      <form
        id={formId}
        className="flex min-h-0 flex-1 flex-col"
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
      >
        <div className="flex-1 space-y-4 overflow-y-auto p-4">
          {bulkAllowed && (
            <SegmentedControl<Mode>
              label="Cách thêm"
              value={mode}
              options={[
                { value: 'one', label: 'Thêm 1' },
                { value: 'many', label: 'Thêm nhiều' },
              ]}
              onChange={setMode}
            />
          )}

          {many ? (
            <div>
              <label className="block">
                <span className={`${LABEL} required`}>Danh sách</span>
                <textarea
                  className="field min-h-60 w-full font-mono"
                  aria-required
                  aria-describedby="bulk-help"
                  placeholder={EXAMPLE}
                  spellCheck={false}
                  value={values.bulk}
                  onChange={(e) => change({ bulk: e.target.value })}
                />
              </label>
              <p id="bulk-help" className="mt-1 text-xs text-muted">
                Mỗi dòng một mục: <strong>tiêu đề, bắt đầu, kết thúc, số ngày</strong>; chỉ tiêu đề bắt buộc. Dấu{' '}
                <code>-</code> đầu dòng là cấp dưới, <code>--</code> là dưới hai cấp. Ngày viết ngày/tháng hoặc
                ngày/tháng/năm; không ghi thì lấy theo mục cha.
              </p>
            </div>
          ) : (
            <>
              {keyType && (
                <div>
                  <label className="block">
                    <span className={`${LABEL} required`}>{TYPE_LABEL[type]} key</span>
                    <input
                      className="field w-40 font-mono uppercase"
                      aria-required
                      value={values.code}
                      autoCapitalize="characters"
                      aria-describedby="code-help"
                      onChange={(e) => change({ code: cleanCode(keyType, e.target.value) })}
                    />
                  </label>
                  <span id="code-help" className={`mt-1 block text-xs ${codeTaken ? 'text-danger' : 'text-muted'}`}>
                    {codeTaken
                      ? 'Key đã được dùng.'
                      : `Từ 1 đến ${CODE_MAX[keyType]} ${keyType === 'project' ? 'ký tự A–Z hoặc 0–9' : 'chữ cái A–Z'}, không đổi được sau khi tạo.`}
                  </span>
                </div>
              )}

              <label className="block">
                <span className={`${LABEL} required`}>Tên</span>
                <input
                  className="field w-full text-base font-medium"
                  aria-required
                  value={values.name}
                  maxLength={MAX_NAME_LENGTH}
                  onChange={(e) => change({ name: e.target.value })}
                />
              </label>

              <div className="flex flex-wrap items-end gap-2">
                <label className="block">
                  <span className={LABEL}>Trạng thái</span>
                  <select
                    className="field"
                    value={values.status}
                    onChange={(e) => change({ status: e.target.value as Status })}
                  >
                    {STATUSES.map((status) => (
                      <option key={status} value={status}>
                        {STATUS_LABEL[status]}
                      </option>
                    ))}
                  </select>
                </label>
                <Button
                  size="sm"
                  aria-pressed={values.urgent && !closed}
                  disabled={closed}
                  className={
                    values.urgent && !closed ? 'flag-urgent border-(--st-border)! bg-(--st-bg)! text-(--st-text)!' : ''
                  }
                  icon={<Flame className="size-4" />}
                  onClick={() => change({ urgent: !values.urgent })}
                >
                  Gấp
                </Button>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <label className="block">
                  <span className={LABEL}>Bắt đầu</span>
                  <DateInput
                    className="field w-full"
                    value={values.start}
                    allowEmpty
                    onCommit={(start) => change({ start, end: values.end && start > values.end ? start : values.end })}
                  />
                </label>
                <label className="block">
                  <span className={LABEL}>Kết thúc</span>
                  <DateInput
                    className="field w-full"
                    value={values.end}
                    min={values.start || undefined}
                    allowEmpty
                    onCommit={(end) => change({ end })}
                  />
                </label>
                <label className="block">
                  <span className={LABEL}>Số ngày</span>
                  <NumberInput
                    className="field w-full"
                    min={1}
                    max={MAX_DURATION}
                    value={dayCount(values.start, values.end)}
                    disabled={!values.start}
                    onCommit={(days) => change({ end: addDays(values.start, days - 1) })}
                  />
                </label>
              </div>

              <label className="block">
                <span className={LABEL}>Mô tả</span>
                <textarea
                  className="field field-sizing-content w-full resize-none"
                  rows={2}
                  value={values.description}
                  maxLength={MAX_DESCRIPTION_LENGTH}
                  onChange={(e) => change({ description: oneLine(e.target.value) })}
                  onKeyDown={(e) => {
                    // Dữ liệu một dòng: Enter vẫn lưu như ô một dòng.
                    if (e.key !== 'Enter' || e.nativeEvent.isComposing) return;
                    e.preventDefault();
                    submit();
                  }}
                />
              </label>
            </>
          )}
        </div>
      </form>

      {analysis && (
        <BulkReview
          rows={analysis.rows}
          problem={analysis.problem}
          failure={error}
          creating={saving}
          onBack={() => {
            setReviewing(false);
            setError(null);
          }}
          onCreate={() => void saveMany()}
        />
      )}
      {leaving && (
        <Dialog
          open
          onClose={() => setLeaving(null)}
          title="Lưu thay đổi?"
          description="Mục mới chưa được tạo."
          actions={[
            { label: 'Ở lại', autoFocus: true },
            {
              label: 'Bỏ',
              variant: 'danger',
              // Đang đi chỗ khác thì chỉ bỏ chữ: việc điều hướng kia tự đóng bảng.
              onClick: () => {
                if (!leaving.then) return close();
                discard(key);
                leaving.then();
              },
            },
            // Chưa đủ thông tin thì ở lại bảng để nhập tiếp.
            { label: 'Lưu', variant: 'primary', onClick: () => submit(leaving.then) },
          ]}
        />
      )}
    </SidePanel>
  );
}
