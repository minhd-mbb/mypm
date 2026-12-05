import { Tooltip } from '../../../shared/ui/Tooltip';
import { STATUS_LABEL, STATUSES, type Computed } from '../domain/types';
import { STATUS_LETTER } from './common';
import { useStatusChange } from './useStatusChange';

/** Đổi trạng thái bằng một cú bấm vào chữ chỉ thị. Trạng thái hiện tại có nền xám; chữ đang trỏ vào có nền đậm. */
export function StatusLetters({ node }: { node: Computed }) {
  const { allowed, edit, choose, dialog } = useStatusChange(node);

  return (
    <>
      <div role="group" aria-label="Trạng thái" className="flex items-center justify-center">
        {STATUSES.map((status) => {
          const current = status === node.status;
          const locked = !allowed.includes(status);
          return (
            <Tooltip key={status} content={`${STATUS_LABEL[status]}${locked ? (edit ? ' (tính từ cấp con)' : ' (chỉ xem)') : ''}`}>
              <button
                type="button"
                aria-label={STATUS_LABEL[status]}
                aria-pressed={current}
                // aria-disabled thay cho disabled để vẫn trỏ, focus và đọc được tooltip.
                aria-disabled={locked || undefined}
                // Chữ bị khóa đậm như chữ bấm được, để màu một trạng thái giống nhau ở mọi cấp.
                className={`status-${status} inline-flex size-6 shrink-0 items-center justify-center rounded text-sm font-normal focus-visible:ring-2 focus-visible:ring-offset-1 focus-visible:ring-focus focus-visible:ring-offset-surface focus-visible:outline-none pointer-coarse:size-11 ${
                  // Trên nền xám dùng sắc đậm của trạng thái để chữ vẫn đạt tương phản AA.
                  current ? 'bg-letter text-(--st-text)' : 'text-(--st-border)'
                } ${locked || current ? 'cursor-default' : 'cursor-pointer hover:bg-(--st-border) hover:text-surface'}`}
                onClick={() => choose(status)}
              >
                {STATUS_LETTER[status]}
              </button>
            </Tooltip>
          );
        })}
      </div>
      {dialog}
    </>
  );
}
