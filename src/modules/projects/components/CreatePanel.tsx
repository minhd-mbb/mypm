import { Flame, X } from 'lucide-react';
import { useState } from 'react';
import { addDays, duration } from '../../../shared/lib/dates';
import { Button } from '../../../shared/ui/Button';
import { DateInput } from '../../../shared/ui/DateInput';
import { Dialog } from '../../../shared/ui/Dialog';
import { Drawer } from '../../../shared/ui/Drawer';
import { MAX_DESCRIPTION_LENGTH, MAX_NAME_LENGTH } from '../domain/changes';
import { CODE_PATTERN } from '../domain/identity';
import { childTypeOf } from '../domain/remove';
import type { Tree } from '../domain/tree';
import { isClosed, STATUS_LABEL, STATUSES, TYPE_LABEL, type Computed, type Status } from '../domain/types';
import { useProjectRoute } from '../routing';
import { useData } from '../store/data';
import { useCreateDrafts, type CreateDraft } from '../store/drafts';
import { useProjectsUi } from '../store/ui';
import { DurationInput } from './DurationInput';

/** Mã chuỗi ngẫu nhiên cho URL; API kiểm tra trùng. */
const newId = () =>
  `n-${Array.from(crypto.getRandomValues(new Uint8Array(12)), (b) => b.toString(16).padStart(2, '0')).join('')}`;

/** Ngày điền sẵn bằng ngày của cha nên thêm mục không làm cha đổi ngày. */
const defaults = (parent: Computed): CreateDraft => ({
  code: '',
  name: '',
  description: '',
  start: parent.start,
  end: parent.end,
  status: 'todo',
  urgent: false,
});

const LABEL = 'mb-1 block text-xs font-medium text-slate-500';

export function CreatePanel({ tree }: { tree: Tree }) {
  const { newParentId } = useProjectRoute();
  const parent = newParentId ? tree.byId[newParentId] : undefined;
  // key: sang cha khác thì bỏ lỗi và hộp xác nhận đang mở.
  return parent ? <Form key={parent.id} parent={parent} /> : null;
}

function Form({ parent }: { parent: Computed }) {
  const { view, openCreate } = useProjectRoute();
  const create = useData((s) => s.create);
  const items = useData((s) => s.items);
  const setExpanded = useProjectsUi((s) => s.setExpanded);
  const { drafts, edit, discard } = useCreateDrafts();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [leaving, setLeaving] = useState(false);

  const type = childTypeOf(parent.type)!;
  const initial = defaults(parent);
  const values = drafts[parent.id] ?? initial;
  const change = (patch: Partial<CreateDraft>) => edit(parent.id, { ...values, ...patch });
  const dirty = (Object.keys(initial) as (keyof CreateDraft)[]).some((key) => values[key] !== initial[key]);

  const isProject = type === 'project';
  const codeTaken = isProject && Object.values(items).some((item) => item.code === values.code);
  const ready = values.name.trim() !== '' && (!isProject || (CODE_PATTERN.test(values.code) && !codeTaken));
  const closed = isClosed(values.status);
  const title = `Thêm ${TYPE_LABEL[type]} vào ${parent.name}`;

  const save = async () => {
    setSaving(true);
    setError(null);
    const result = await create({
      id: newId(),
      parentId: parent.id,
      name: values.name.trim(),
      description: values.description,
      start: values.start,
      end: values.end,
      status: values.status,
      urgent: values.urgent && !closed,
      ...(isProject ? { code: values.code } : {}),
    });
    setSaving(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    // Mở nhánh cha để thấy mục vừa tạo.
    if (view !== 'calendar') setExpanded({ [`${view}:${parent.id}`]: true });
    discard(parent.id);
    openCreate(null);
  };

  const close = () => {
    discard(parent.id);
    openCreate(null);
  };
  const requestClose = () => (dirty ? setLeaving(true) : close());

  return (
    <Drawer open side="right" title={title} onClose={requestClose}>
      <header className="flex items-center gap-2 border-b border-line px-4 py-3">
        <h2 className="min-w-0 flex-1 truncate text-sm font-semibold">{title}</h2>
        <Button variant="icon" size="sm" aria-label="Đóng" onClick={requestClose}>
          <X className="size-5" />
        </Button>
      </header>

      <form
        className="flex min-h-0 flex-1 flex-col"
        onSubmit={(e) => {
          e.preventDefault();
          if (ready && !saving) void save();
        }}
      >
        <div className="flex-1 space-y-4 overflow-y-auto p-4">
          {isProject && (
            <div>
              <label className="block">
                <span className={LABEL}>Project key</span>
                <input
                  className="field w-40 font-mono uppercase"
                  value={values.code}
                  maxLength={8}
                  autoCapitalize="characters"
                  aria-describedby="code-help"
                onChange={(e) => change({ code: e.target.value.toUpperCase().replace(/[^A-Z]/g, '') })}
                />
              </label>
              <span id="code-help" className={`mt-1 block text-xs ${codeTaken ? 'text-danger' : 'text-muted'}`}>
                {codeTaken ? 'Key đã được dùng.' : 'Từ 1 đến 8 chữ cái A–Z, không đổi được sau khi tạo.'}
              </span>
            </div>
          )}

          <label className="block">
            <span className={LABEL}>Tên</span>
            <input
              className="field w-full text-base font-medium"
              value={values.name}
              maxLength={MAX_NAME_LENGTH}
              onChange={(e) => change({ name: e.target.value })}
            />
          </label>

          <div className="flex flex-wrap items-end gap-2">
            <label className="block">
              <span className={LABEL}>Trạng thái</span>
              <select className="field" value={values.status} onChange={(e) => change({ status: e.target.value as Status })}>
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
              className={values.urgent && !closed ? 'flag-urgent border-(--st-border)! bg-(--st-bg)! text-(--st-text)!' : ''}
              iconStart={<Flame className="size-4" />}
              onClick={() => change({ urgent: !values.urgent })}
            >
              Urgent
            </Button>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <label className="block">
              <span className={LABEL}>Bắt đầu</span>
              <DateInput
                className="field w-full"
                value={values.start}
                onCommit={(start) => change({ start, end: start > values.end ? start : values.end })}
              />
            </label>
            <label className="block">
              <span className={LABEL}>Kết thúc</span>
              <DateInput className="field w-full" value={values.end} min={values.start} onCommit={(end) => change({ end })} />
            </label>
            <label className="block">
              <span className={LABEL}>Số ngày</span>
              <DurationInput
                className="field w-full"
                value={duration(values.start, values.end)}
                onCommit={(days) => change({ end: addDays(values.start, days - 1) })}
              />
            </label>
          </div>

          <label className="block">
            <span className={LABEL}>Mô tả</span>
            <textarea
              className="field min-h-28 w-full"
              value={values.description}
              maxLength={MAX_DESCRIPTION_LENGTH}
              onChange={(e) => change({ description: e.target.value })}
            />
          </label>

          <div className="flex flex-wrap items-center justify-end gap-2">
            {error && (
              <span role="alert" className="text-sm font-semibold text-danger">
                {error}
              </span>
            )}
            <Button type="submit" size="sm" variant="primary" disabled={!ready} loading={saving}>
              Save
            </Button>
          </div>
        </div>
      </form>

      {leaving && (
        <Dialog
          open
          onClose={() => setLeaving(false)}
          title="Lưu thay đổi?"
          description="Mục mới chưa được tạo."
          actions={[
            { label: 'Ở lại', autoFocus: true },
            { label: 'Bỏ', variant: 'danger', onClick: close },
            // Chưa đủ thông tin thì ở lại bảng để nhập tiếp.
            { label: 'Lưu', variant: 'primary', onClick: () => ready && void save() },
          ]}
        />
      )}
    </Drawer>
  );
}
