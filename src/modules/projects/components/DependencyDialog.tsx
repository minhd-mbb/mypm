import { useMemo, useState } from 'react';
import { floatMessage } from '../../../shared/lib/floatMessage';
import { Button } from '../../../shared/ui/Button';
import { Dialog } from '../../../shared/ui/Dialog';
import { ArrowDown, Dependency, Swap, X } from '../../../shared/ui/icons';
import { linkProblem, schedule } from '../domain/dependency';
import { searchNodes } from '../domain/search';
import { buildTree, subtreeIds } from '../domain/tree';
import type { Computed } from '../domain/types';
import { formatDate } from '../../../shared/lib/dates';
import { useData } from '../store/data';
import { useRightsOf } from '../store/rights';
import { useLock } from '../store/useLock';
import { TypeBadge } from './common';
import { OutlineTree } from './OutlineTree';

/** Popup chọn hai mục cùng cấp rồi nối: Node 1 (trước) → Node 2 (sau). */
export function DependencyDialog({ onClose }: { onClose: () => void }) {
  const items = useData((s) => s.items);
  const link = useData((s) => s.link);
  const rights = useRightsOf();
  const lockId = useLock();
  const tree = useMemo(() => buildTree(items), [items]);
  const rootIds = lockId ? [lockId] : tree.rootIds;
  const [query, setQuery] = useState('');
  /** Kết quả tìm đang đứng: từ khóa và vị trí; `null` khi chưa tìm. */
  const [found, setFound] = useState<{ query: string; index: number; id: string | null } | null>(null);
  const [picked, setPicked] = useState<(string | null)[]>([null, null]);
  const [first, second] = picked.map((id) => (id ? tree.byId[id] : undefined));
  const taken = useMemo(() => new Set(Object.values(items).map((item) => item.predecessorId)), [items]);

  const search = () => {
    const ids = rootIds.flatMap((id) => subtreeIds(tree, id));
    const hits = searchNodes(tree, ids, query, ids.length);
    const index = found?.query === query && hits.length ? (found.index + 1) % hits.length : 0;
    setFound({ query, index, id: hits[index]?.id ?? null });
  };

  const disabledReason = (node: Computed): string | undefined => {
    if (node.type === 'space') return 'Không nối được Space';
    // Đang chọn Node 2: phải cùng cấp Node 1 và chưa có mục trước.
    if (first && !second && node.id !== first.id) {
      if (node.type !== first.type) return 'Khác cấp với Node 1';
      if (node.predecessorId && items[node.predecessorId]) return 'Đã có mục trước';
    }
    if (!first && node.predecessorId && taken.has(node.id)) return 'Đã đủ kết nối';
    return undefined;
  };
  const pick = (id: string) => {
    if (picked.includes(id)) return;
    setPicked(([a, b]) => (a ? [a, id] : [id, b]));
  };
  const drop = (slot: 0 | 1) => setPicked((now) => now.map((id, i) => (i === slot ? null : id)));

  const problem =
    first && second
      ? !rights(first.id).edit || !rights(second.id).edit
        ? 'Cần quyền sửa cả hai mục.'
        : linkProblem(items, first.id, second.id, tree)
      : null;
  /** Ngày của Node 2 sau khi nối. */
  const [fromId, toId] = first && second && !problem ? [first.id, second.id] : [];
  const preview = useMemo(
    () =>
      toId ? buildTree(schedule({ ...items, [toId]: { ...items[toId], predecessorId: fromId } })).byId[toId] : undefined,
    [items, fromId, toId],
  );

  const connect = () => {
    if (!first || !second) return;
    const refused = link(first.id, second.id);
    floatMessage.show({
      content: refused ?? `Đã nối “${first.name}” → “${second.name}”.`,
      highlight: refused ? 'error' : 'success',
      timeout: 5,
    });
    if (!refused) onClose();
  };

  const card = (slot: 0 | 1, node: Computed | undefined) => (
    <div role="group" aria-label={`Node ${slot + 1}`}>
      <p className="mb-1 text-xs font-medium text-secondary">{`Node ${slot + 1} (${slot === 0 ? 'trước' : 'sau'})`}</p>
      {node ? (
        <div className="flex items-start gap-2 rounded-lg border border-line p-3">
          <TypeBadge type={node.type} />
          <div className="min-w-0 flex-1">
            <p className="text-sm font-medium wrap-break-word">{node.name}</p>
            <p className="text-xs text-secondary tabular-nums">
              {formatDate(node.start)} – {formatDate(node.end)}
            </p>
          </div>
          <Button variant="icon" size="sm" aria-label={`Bỏ Node ${slot + 1}`} onClick={() => drop(slot)}>
            <X className="size-4" aria-hidden />
          </Button>
        </div>
      ) : (
        <p className="rounded-lg border border-dashed border-line p-3 text-sm text-muted">Chọn trong cây.</p>
      )}
    </div>
  );

  return (
    <Dialog open onClose={onClose} title="Dependency" size="xl" actions={[{ label: 'Đóng' }]}>
      <div className="grid gap-4 md:grid-cols-[3fr_2fr]">
        <div className="min-w-0">
          <input
            type="search"
            className="field mb-2 w-full"
            aria-label="Tìm node"
            placeholder="Tìm node… (Enter)"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key !== 'Enter') return;
              e.preventDefault();
              search();
            }}
          />
          {found && !found.id && query === found.query && <p className="mb-2 text-sm text-secondary">Không tìm thấy.</p>}
          <div className="h-[40dvh] overflow-auto rounded-lg border border-line md:h-[55dvh]">
            <OutlineTree
              tree={tree}
              rootIds={rootIds}
              reveal={found?.id}
              onPick={pick}
              disabledReason={disabledReason}
              mark={(id) =>
                picked.includes(id) ? (
                  <span className="rounded-full bg-primary px-2 text-xs font-bold text-inverse">{picked.indexOf(id) + 1}</span>
                ) : null
              }
            />
          </div>
        </div>
        <div className="flex min-w-0 flex-col gap-2">
          {card(0, first)}
          <ArrowDown className="mx-auto size-5 shrink-0 text-muted" />
          {card(1, second)}
          {preview && (
            <p className="text-sm text-secondary">
              Node 2 sẽ là {formatDate(preview.start)} – {formatDate(preview.end)}.
            </p>
          )}
          {problem && (
            <p role="alert" className="text-sm font-semibold text-danger dark:text-red-300">
              {problem}
            </p>
          )}
          <div className="flex flex-wrap justify-end gap-2">
            <Button
              icon={<Swap className="size-4" aria-hidden />}
              disabled={!first || !second}
              onClick={() => setPicked(([a, b]) => [b, a])}
            >
              Đảo thứ tự
            </Button>
            <Button
              variant="primary"
              icon={<Dependency className="size-4" aria-hidden />}
              disabled={!first || !second || !!problem}
              onClick={connect}
            >
              Kết nối
            </Button>
          </div>
        </div>
      </div>
    </Dialog>
  );
}
