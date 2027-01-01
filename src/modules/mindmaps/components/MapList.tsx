/** Cột danh sách bản vẽ: tạo, mở, đổi tên, xóa. */
import { useState } from 'react';
import { NavLink, useMatch, useNavigate } from 'react-router';
import { Button } from '../../../shared/ui/Button';
import { Dialog } from '../../../shared/ui/Dialog';
import { Pencil, Plus, Trash2 } from '../../../shared/ui/icons';
import { Tooltip } from '../../../shared/ui/Tooltip';
import { isName, MAX_NAME } from '../domain/doc';
import { useMaps } from '../store/maps';
import type { MapSummary } from '../sync/api';
import { useCreateMap } from './useCreateMap';

export function CreateMapButton({ onDone }: { onDone?: () => void }) {
  const { create, busy } = useCreateMap(onDone);
  return (
    <Button variant="primary" loading={busy} onClick={create}>
      Tạo bản vẽ
      <Plus className="size-4" aria-hidden />
    </Button>
  );
}

const ACTION =
  'inline-flex size-7 shrink-0 cursor-pointer items-center justify-center rounded-full text-secondary opacity-0 group-hover:opacity-100 hover:bg-hover hover:text-ink focus-visible:opacity-100 focus-visible:ring-2 focus-visible:ring-offset-1 focus-visible:ring-focus focus-visible:ring-offset-surface focus-visible:outline-none pointer-coarse:size-11 pointer-coarse:opacity-100';

export function MapList({ onNavigate }: { onNavigate: () => void }) {
  const list = useMaps((s) => s.list);
  const [renaming, setRenaming] = useState<string | null>(null);
  const [removing, setRemoving] = useState<MapSummary | null>(null);
  const current = useMatch('/mindmaps/:id')?.params.id;
  const navigate = useNavigate();

  const rename = async (map: MapSummary, value: string) => {
    setRenaming(null);
    const name = value.trim();
    if (!isName(name) || name === map.name) return;
    const { open, edit, flushAll } = useMaps.getState();
    // Bản không đang mở thì lấy bản mới nhất trước, để không đè hoặc xung đột với thay đổi ở nơi khác.
    if (map.id !== current && (await open(map.id)) !== 'ready') return;
    edit(map.id, (doc) => ({ ...doc, name }));
    if (map.id !== current) void flushAll();
  };

  const remove = async (map: MapSummary) => {
    if (!(await useMaps.getState().remove(map.id))) return;
    if (map.id === current) void navigate('/mindmaps', { replace: true });
  };

  return (
    <div className="flex flex-col gap-2 p-2">
      <CreateMapButton onDone={onNavigate} />
      <ul className="flex flex-col gap-0.5">
        {list.map((map) => (
          <li key={map.id} className="group flex items-center gap-1">
            {renaming === map.id ? (
              <input
                aria-label="Tên bản vẽ"
                className="field min-w-0 flex-1 text-sm"
                defaultValue={map.name}
                maxLength={MAX_NAME}
                autoFocus
                onFocus={(e) => e.target.select()}
                onBlur={(e) => void rename(map, e.target.value)}
                onKeyDown={(e) => {
                  if (e.nativeEvent.isComposing) return;
                  if (e.key === 'Enter') e.currentTarget.blur();
                  else if (e.key === 'Escape') {
                    e.preventDefault();
                    e.stopPropagation();
                    setRenaming(null);
                  }
                }}
              />
            ) : (
              <>
                <NavLink
                  to={`/mindmaps/${map.id}`}
                  onClick={onNavigate}
                  className="min-w-0 flex-1 truncate rounded-lg px-2 py-1.5 text-sm hover:bg-hover aria-[current=page]:bg-selected aria-[current=page]:font-semibold aria-[current=page]:text-selected-ink pointer-coarse:min-h-11"
                >
                  {map.name}
                </NavLink>
                <Tooltip content="Đổi tên">
                  <button type="button" className={ACTION} aria-label={`Đổi tên bản vẽ ${map.name}`} onClick={() => setRenaming(map.id)}>
                    <Pencil className="size-3.5" aria-hidden />
                  </button>
                </Tooltip>
                <Tooltip content="Xóa">
                  <button type="button" className={ACTION} aria-label={`Xóa bản vẽ ${map.name}`} onClick={() => setRemoving(map)}>
                    <Trash2 className="size-3.5" aria-hidden />
                  </button>
                </Tooltip>
              </>
            )}
          </li>
        ))}
      </ul>
      <Dialog
        open={!!removing}
        onClose={() => setRemoving(null)}
        title="Xóa bản vẽ?"
        description={removing ? `“${removing.name}” và mọi node trong đó sẽ bị xóa. Không hoàn tác được.` : undefined}
        actions={[{ label: 'Hủy' }, { label: 'Xóa', variant: 'danger', onClick: () => removing && void remove(removing) }]}
      />
    </div>
  );
}
