import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { MODULE_IDS, MODULE_LABEL, type ModuleId } from '../../../shared/domain/modules';
import { useNotice } from '../../../shared/lib/notice';
import { Button } from '../../../shared/ui/Button';
import { EmptyState } from '../../../shared/ui/EmptyState';
import { listContainers, readAccess, writeAccess, type Access, type Container, type ManagedUser, type Result } from '../store/users';
import { useLoad } from '../store/useLoad';

interface Loaded {
  containers: Container[];
  access: Access;
}

interface Props {
  user: ManagedUser;
  onDirty: (dirty: boolean) => void;
}

export function UserAccessForm({ user, onDirty }: Props) {
  if (user.role === 'superadmin') {
    return (
      <div className="space-y-3">
        <Modules chosen={new Set(MODULE_IDS)} disabled />
        <p className="text-sm text-secondary">Superadmin thấy toàn bộ, không cần gán Space hoặc Project.</p>
      </div>
    );
  }
  return <Grants userId={user.id} onDirty={onDirty} />;
}

const row = 'flex min-h-8 items-center gap-2 text-sm pointer-coarse:min-h-11';

/** Các chức năng ở thanh trái mà user được dùng. */
function Modules({ chosen, disabled, onToggle }: { chosen: Set<ModuleId>; disabled: boolean; onToggle?: (id: ModuleId) => void }) {
  return (
    <fieldset className="space-y-1">
      <legend className="text-sm font-semibold">Chức năng</legend>
      <div className="flex flex-wrap gap-x-4">
        {MODULE_IDS.map((id) => (
          <label key={id} className={row}>
            <input
              type="checkbox"
              className="size-4 shrink-0"
              checked={chosen.has(id)}
              disabled={disabled}
              onChange={() => onToggle?.(id)}
            />
            {MODULE_LABEL[id]}
          </label>
        ))}
      </div>
      <p className="text-xs text-secondary">Người dùng và Ngày lễ trong Cài đặt luôn chỉ dành cho Superadmin.</p>
    </fieldset>
  );
}

function Grants({ userId, onDirty }: { userId: string; onDirty: Props['onDirty'] }) {
  const load = useCallback(async (): Promise<Result<Loaded>> => {
    const [containers, access] = await Promise.all([listContainers(), readAccess(userId)]);
    if (!containers.ok) return containers;
    if (!access.ok) return access;
    return { ok: true, data: { containers: containers.data, access: access.data } };
  }, [userId]);
  const [loaded, reload] = useLoad(load);
  if (loaded.state === 'loading') return <EmptyState tone="loading" title="Đang tải…" />;
  if (loaded.state === 'error') {
    return <EmptyState tone="error" title={loaded.error} action={<Button onClick={reload}>Thử lại</Button>} />;
  }
  return <Form userId={userId} {...loaded.data} onDirty={onDirty} />;
}

const same = <T,>(a: Set<T>, b: Set<T>) => a.size === b.size && [...a].every((one) => b.has(one));

const toggled = <T,>(set: Set<T>, one: T) => {
  const next = new Set(set);
  if (!next.delete(one)) next.add(one);
  return next;
};

/**
 * Chức năng và cây Space → Project, lưu chung một lần. Chọn cả Space thì Project bên trong đã nằm trong quyền, không
 * lưu riêng.
 */
function Form({ userId, containers, access, onDirty }: Loaded & { userId: string; onDirty: Props['onDirty'] }) {
  const [saved, setSaved] = useState(() => ({ items: new Set(access.itemIds), modules: new Set(access.modules) }));
  const [chosen, setChosen] = useState(saved);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const dirty = !same(chosen.items, saved.items) || !same(chosen.modules, saved.modules);
  useEffect(() => onDirty(dirty), [dirty, onDirty]);

  const spaces = containers.filter((one) => one.type === 'space');
  const projectsOf = (spaceId: string) => containers.filter((one) => one.type === 'project' && one.parentId === spaceId);
  const change = (next: typeof chosen) => {
    setChosen(next);
    setError(null);
  };

  const save = async (event: FormEvent) => {
    event.preventDefault();
    const covered = new Set(
      spaces.filter((space) => chosen.items.has(space.id)).flatMap((space) => projectsOf(space.id).map((p) => p.id)),
    );
    const itemIds = [...chosen.items].filter((id) => !covered.has(id));
    const modules = MODULE_IDS.filter((id) => chosen.modules.has(id));
    setBusy(true);
    const result = await writeAccess(userId, { itemIds, modules });
    setBusy(false);
    if (!result.ok) return setError(result.error);
    useNotice.getState().show('Đã lưu');
    const next = { items: new Set(itemIds), modules: new Set(modules) };
    setSaved(next);
    setChosen(next);
  };

  const item = (one: Container, forced: boolean) => (
    <label className={row}>
      <input
        type="checkbox"
        className="size-4 shrink-0"
        checked={forced || chosen.items.has(one.id)}
        disabled={forced || busy}
        onChange={() => change({ ...chosen, items: toggled(chosen.items, one.id) })}
      />
      <span className={`min-w-0 truncate ${one.type === 'space' ? 'font-semibold' : ''}`}>{one.name}</span>
      <span className="text-xs text-secondary">{one.code}</span>
    </label>
  );

  return (
    <form onSubmit={save} className="space-y-3">
      <Modules
        chosen={chosen.modules}
        disabled={busy}
        onToggle={(id) => change({ ...chosen, modules: toggled(chosen.modules, id) })}
      />
      <p className="border-t border-line pt-3 text-sm text-secondary">
        Gán cả Space thì thấy mọi Project trong đó, kể cả Project thêm sau này.
      </p>
      {spaces.length === 0 && <p className="text-sm">Chưa có Space nào.</p>}
      <ul className="space-y-1">
        {spaces.map((space) => (
          <li key={space.id}>
            {item(space, false)}
            <ul className="pl-6">
              {projectsOf(space.id).map((project) => (
                <li key={project.id}>{item(project, chosen.items.has(space.id))}</li>
              ))}
            </ul>
          </li>
        ))}
      </ul>
      {error && (
        <p role="alert" className="text-sm font-semibold text-danger">
          {error}
        </p>
      )}
      <div className="flex justify-end">
        <Button type="submit" variant="primary" loading={busy} disabled={!dirty}>
          Lưu
        </Button>
      </div>
    </form>
  );
}
