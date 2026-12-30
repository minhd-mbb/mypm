import { X } from '../../../shared/ui/icons';
import { Link } from 'react-router';
import { useCanUse } from '../../../shared/auth/session';
import { formatDate, formatShort, weekday } from '../../../shared/lib/dates';
import { Button } from '../../../shared/ui/Button';
import { filterJournal, journalByDay, type JournalEntry, type JournalFilter } from '../domain/report';

const WEEKDAY = ['Chủ nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'];

interface Props {
  journal: JournalEntry[];
  filter: JournalFilter;
  /** Tên của mục đang lọc; có thể là cấp trên, không có dòng nhật ký nào của riêng nó. */
  filterName?: string;
  onClear: () => void;
}

/** Nhật ký các lần check-in, nhóm theo ngày, mới trước. */
export function CheckInJournal({ journal, filter, filterName, onClear }: Props) {
  const canOpen = useCanUse('projects');
  const shown = filterJournal(journal, filter);
  const filtered = Boolean(filter.itemId || filter.day);
  const label = [filterName, filter.day && formatShort(filter.day)]
    .filter(Boolean)
    .join(' · ');

  return (
    <section aria-label="Nhật ký" className="overflow-hidden rounded-lg border border-line-contrast bg-surface">
      <div className="flex flex-wrap items-center gap-2 bg-neutral px-3 py-2 text-inverse">
        <h2 className="text-xs font-semibold uppercase">Nhật ký</h2>
        {filtered && (
          <>
            <span className="rounded bg-selected px-2 py-0.5 text-xs text-selected-ink">Đang lọc: {label}</span>
            <Button size="sm" onClick={onClear}>
              <X className="size-4" />
              Bỏ lọc
            </Button>
          </>
        )}
      </div>
      {shown.length === 0 && <p className="px-3 py-4 text-sm text-secondary">Không có lần check-in nào khớp.</p>}
      {journalByDay(shown).map(({ day, entries }) => (
        <div key={day}>
          <h3 className="border-t border-line-contrast bg-bar px-3 py-1 text-xs font-bold text-ink">
            {`${WEEKDAY[weekday(day)]} ${formatDate(day)} · ${entries.length} lần`}
          </h3>
          <ul>
            {entries.map((entry) => (
              <li key={entry.id} className="flex flex-wrap items-baseline gap-x-3 border-t border-line-contrast px-3 py-1.5 text-sm">
                <span className="w-10 shrink-0 font-medium text-ink tabular-nums">{entry.time}</span>
                {canOpen ? (
                  <Link
                    to={`/projects/list?item=${entry.itemId}`}
                    title={entry.path}
                    className="max-w-64 shrink-0 truncate font-medium hover:underline"
                  >
                    {entry.name}
                  </Link>
                ) : (
                  <span title={entry.path} className="max-w-64 shrink-0 truncate font-medium">
                    {entry.name}
                  </span>
                )}
                <span className="min-w-40 flex-1 break-words text-body">{entry.note}</span>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </section>
  );
}
