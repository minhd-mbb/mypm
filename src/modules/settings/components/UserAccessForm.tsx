import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { useNotice } from '../../../shared/lib/notice';
import { Button } from '../../../shared/ui/Button';
import { EmptyState } from '../../../shared/ui/EmptyState';
import { listContainers, readGrants, writeGrants, type Container, type ManagedUser, type Result } from '../store/users';
import { useLoad } from '../store/useLoad';

interface Access {
  containers: Container[];
  granted: string[];
}

interface Props {
  user: ManagedUser;
  onDirty: (dirty: boolean) => void;
}

export function UserAccessForm({ user, onDirty }: Props) {
  if (user.role === 'superadmin') {
    return <p className="text-sm text-secondary">Superadmin thấy toàn bộ, không cần gán Space hoặc Project.</p>;
  }
  return <Grants userId={user.id} onDirty={onDirty} />;
}

function Grants({ userId, onDirty }: { userId: string; onDirty: Props['onDirty'] }) {
  const load = useCallback(async (): Promise<Result<Access>> => {
    const [containers, granted] = await Promise.all([listContainers(), readGrants(userId)]);
    if (!containers.ok) return containers;
    if (!granted.ok) return granted;
    return { ok: true, data: { containers: containers.data, granted: granted.data } };
  }, [userId]);
  const [access, reload] = useLoad(load);
  if (access.state === 'loading') return <EmptyState tone="loading" title="Đang tải…" />;
  if (access.state === 'error') {
    return <EmptyState tone="error" title={access.error} action={<Button onClick={reload}>Thử lại</Button>} />;
  }
  return <Tree userId={userId} {...access.data} onDirty={onDirty} />;
}

const same = (a: Set<string>, b: Set<string>) => a.size === b.size && [...a].every((id) => b.has(id));

/** Cây Space → Project. Chọn cả Space thì Project bên trong đã nằm trong quyền, không lưu riêng. */
function Tree({ userId, containers, granted, onDirty }: Access & { userId: string; onDirty: Props['onDirty'] }) {
  const [saved, setSaved] = useState(() => new Set(granted));
  const [chosen, setChosen] = useState(saved);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const dirty = !same(chosen, saved);
  useEffect(() => onDirty(dirty), [dirty, onDirty]);

  const spaces = containers.filter((one) => one.type === 'space');
  const projectsOf = (spaceId: string) => containers.filter((one) => one.type === 'project' && one.parentId === spaceId);
  const toggle = (id: string) => {
    const next = new Set(chosen);
    if (!next.delete(id)) next.add(id);
    setChosen(next);
    setError(null);
  };

  const save = async (event: FormEvent) => {
    event.preventDefault();
    const covered = new Set(
      spaces.filter((space) => chosen.has(space.id)).flatMap((space) => projectsOf(space.id).map((p) => p.id)),
    );
    const wanted = [...chosen].filter((id) => !covered.has(id));
    setBusy(true);
    const result = await writeGrants(userId, wanted);
    setBusy(false);
    if (!result.ok) return setError(result.error);
    useNotice.getState().show('Đã lưu');
    const next = new Set(wanted);
    setSaved(next);
    setChosen(next);
  };

  const row = (one: Container, forced: boolean) => (
    <label className="flex min-h-8 items-center gap-2 text-sm pointer-coarse:min-h-11">
      <input
        type="checkbox"
        className="size-4 shrink-0"
        checked={forced || chosen.has(one.id)}
        disabled={forced || busy}
        onChange={() => toggle(one.id)}
      />
      <span className={`min-w-0 truncate ${one.type === 'space' ? 'font-semibold' : ''}`}>{one.name}</span>
      <span className="text-xs text-secondary">{one.code}</span>
    </label>
  );

  return (
    <form onSubmit={save} className="space-y-3">
      <p className="text-sm text-secondary">Gán cả Space thì thấy mọi Project trong đó, kể cả Project thêm sau này.</p>
      {spaces.length === 0 && <p className="text-sm">Chưa có Space nào.</p>}
      <ul className="space-y-1">
        {spaces.map((space) => (
          <li key={space.id}>
            {row(space, false)}
            <ul className="pl-6">
              {projectsOf(space.id).map((project) => (
                <li key={project.id}>{row(project, chosen.has(space.id))}</li>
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
