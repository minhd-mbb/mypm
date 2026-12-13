import { STATUS_LABEL, STATUSES, type Computed, type Status } from '../domain/types';
import { StatusIcon } from './common';
import { useStatusChange } from './useStatusChange';

/** Ô chọn trạng thái ở bảng chi tiết. */
export function StatusField({ node }: { node: Computed }) {
  const { allowed, choose, dialog } = useStatusChange(node);

  return (
    <>
      <span
        className={`status-${node.status} inline-flex min-h-8 items-center gap-1 rounded-full bg-(--st-bg) pr-2 pl-3 text-(--st-text) pointer-coarse:min-h-11`}
      >
        <StatusIcon status={node.status} decorative />
        <select
          className="cursor-pointer rounded-full bg-transparent py-1 pr-1 text-xs font-bold tracking-wide uppercase focus-visible:ring-2 focus-visible:ring-offset-1 focus-visible:ring-focus focus-visible:ring-offset-surface focus-visible:outline-none pointer-coarse:min-h-11"
          aria-label="Trạng thái"
          value={node.status}
          onChange={(e) => choose(e.target.value as Status)}
        >
          {STATUSES.filter((s) => allowed.includes(s) || s === node.status).map((s) => (
            <option key={s} value={s} disabled={!allowed.includes(s)} className="bg-surface text-ink">
              {STATUS_LABEL[s]}
            </option>
          ))}
        </select>
      </span>
      {dialog}
    </>
  );
}
