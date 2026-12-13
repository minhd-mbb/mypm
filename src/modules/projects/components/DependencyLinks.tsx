import { Button } from '../../../shared/ui/Button';
import { X } from '../../../shared/ui/icons';
import { successorOf } from '../domain/dependency';
import type { Computed } from '../domain/types';
import { useProjectRoute } from '../routing';
import { useData } from '../store/data';
import { useRightsOf } from '../store/rights';

/** Mục trước, mục sau của một mục ở bảng Chi tiết, kèm nút bỏ kết nối. */
export function DependencyLinks({ node }: { node: Computed }) {
  const items = useData((s) => s.items);
  const unlink = useData((s) => s.unlink);
  const rights = useRightsOf();
  const { openDetail } = useProjectRoute();
  const next = successorOf(items, node.id);
  const links: { label: string; other: string; successor: string }[] = [
    ...(node.predecessorId ? [{ label: 'Mục trước', other: node.predecessorId, successor: node.id }] : []),
    ...(next ? [{ label: 'Mục sau', other: next, successor: next }] : []),
  ];
  if (!links.length) return null;
  return (
    <div>
      <span className="mb-1 block text-xs font-medium text-secondary">Kết nối</span>
      <ul className="divide-y divide-line rounded-md border border-line">
        {links.map(({ label, other, successor }) => {
          const item = items[other];
          return (
            <li key={label} className="flex items-center gap-2 px-3 py-1.5 text-sm">
              <span className="w-20 shrink-0 text-xs text-secondary">{label}</span>
              {item ? (
                <button
                  type="button"
                  className="min-w-0 flex-1 cursor-pointer wrap-break-word text-left hover:underline"
                  onClick={() => openDetail(other)}
                >
                  {item.name}
                </button>
              ) : (
                <span className="min-w-0 flex-1 text-muted">Một mục bạn không được xem</span>
              )}
              {/* Bỏ nối cần quyền sửa cả hai mục. */}
              {item && rights(node.id).edit && rights(other).edit && (
                <Button size="sm" icon={<X className="size-3.5" aria-hidden />} onClick={() => unlink(successor)}>
                  Bỏ kết nối
                </Button>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
