import { ChevronLeft, ChevronRight, Trash2 } from '../../../shared/ui/icons';
import { useState, type FormEvent } from 'react';
import { todayIso, weekday } from '../../../shared/lib/dates';
import { floatMessage } from '../../../shared/lib/floatMessage';
import { Button } from '../../../shared/ui/Button';
import { DateInput } from '../../../shared/ui/DateInput';
import { Dialog } from '../../../shared/ui/Dialog';
import { EmptyState } from '../../../shared/ui/EmptyState';
import { holidayDates, MAX_HOLIDAY_NAME, MAX_HOLIDAY_RANGE, type Holiday } from '../../projects';
import { SettingsFrame } from '../components/SettingsFrame';
import { addHolidays, listHolidays, removeHoliday } from '../store/holidays';
import { useLoad } from '../store/useLoad';

const WEEKDAY = ['Chủ Nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'];
const INPUT =
  'min-h-10 rounded-lg border border-input bg-surface px-2 text-sm focus-visible:ring-2 focus-visible:ring-offset-1 focus-visible:ring-focus focus-visible:ring-offset-surface focus-visible:outline-none';

const shortDate = (iso: string) => iso.split('-').reverse().join('/');

export function HolidaysPage() {
  const [holidays, reload] = useLoad(listHolidays);
  /** Thay đổi sau lần đọc đầu, để không phải tải lại cả danh sách. */
  const [added, setAdded] = useState<Holiday[]>([]);
  const [removed, setRemoved] = useState<ReadonlySet<string>>(new Set());
  const [year, setYear] = useState(() => Number(todayIso().slice(0, 4)));
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [name, setName] = useState('');
  const [problem, setProblem] = useState('');
  const [busy, setBusy] = useState(false);
  const [asking, setAsking] = useState<Holiday | null>(null);

  const all = new Map(
    [...(holidays.state === 'ready' ? holidays.data : []), ...added].map((h) => [h.date, h] as const),
  );
  const list = [...all.values()]
    .filter((h) => !removed.has(h.date) && h.date.startsWith(`${year}-`))
    .sort((a, b) => a.date.localeCompare(b.date));

  const fail = (content: string) => floatMessage.show({ content, highlight: 'error', timeout: 5 });

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!from || !name.trim()) return setProblem('Cần ngày bắt đầu và tên.');
    const end = to || from;
    if (holidayDates(from, end).length === 0) {
      return setProblem(`Đến ngày phải từ ngày bắt đầu, tối đa ${MAX_HOLIDAY_RANGE} ngày.`);
    }
    setProblem('');
    setBusy(true);
    const result = await addHolidays({ from, to: end, name: name.trim() });
    setBusy(false);
    if (!result.ok) return fail(result.error);
    setAdded((old) => [...old, ...result.data]);
    setRemoved((old) => new Set([...old].filter((day) => !result.data.some((h) => h.date === day))));
    setYear(Number(from.slice(0, 4)));
    setFrom('');
    setTo('');
    setName('');
    floatMessage.show({ content: `Đã thêm ${result.data.length} ngày lễ`, highlight: 'success', timeout: 5 });
  };

  const remove = async ({ date }: Holiday) => {
    const result = await removeHoliday(date);
    if (!result.ok) return fail(result.error);
    setRemoved((old) => new Set([...old, date]));
    floatMessage.show({ content: `Đã xóa ngày ${shortDate(date)}`, highlight: 'success', timeout: 5 });
  };

  return (
    <SettingsFrame title="Ngày lễ">
      <section className="mx-auto max-w-2xl space-y-4">
        <p className="text-sm text-secondary">Ngày lễ được đánh dấu như ngày nghỉ trong file Excel xuất từ Gantt.</p>
        <form onSubmit={(e) => void submit(e)} noValidate className="flex flex-wrap items-end gap-2">
          <label className="flex flex-col gap-1 text-xs font-medium text-secondary">
            Từ ngày
            <DateInput className={INPUT} allowEmpty value={from} onCommit={setFrom} />
          </label>
          <label className="flex flex-col gap-1 text-xs font-medium text-secondary">
            Đến ngày
            <DateInput className={INPUT} allowEmpty value={to} onCommit={setTo} />
          </label>
          <label className="flex min-w-40 flex-1 flex-col gap-1 text-xs font-medium text-secondary">
            Tên ngày lễ
            <input className={INPUT} value={name} maxLength={MAX_HOLIDAY_NAME} onChange={(e) => setName(e.target.value)} />
          </label>
          <Button type="submit" variant="primary" loading={busy}>
            Thêm
          </Button>
          {problem && (
            <p role="alert" className="w-full text-sm text-danger">
              {problem}
            </p>
          )}
        </form>

        <div className="flex items-center gap-2">
          <Button variant="icon" size="sm" aria-label="Năm trước" onClick={() => setYear(year - 1)}>
            <ChevronLeft className="size-4" aria-hidden />
          </Button>
          <h2 className="text-sm font-semibold tabular-nums">Năm {year}</h2>
          <Button variant="icon" size="sm" aria-label="Năm sau" onClick={() => setYear(year + 1)}>
            <ChevronRight className="size-4" aria-hidden />
          </Button>
        </div>

        {holidays.state === 'loading' && <EmptyState tone="loading" title="Đang tải…" />}
        {holidays.state === 'error' && (
          <EmptyState tone="error" title={holidays.error} action={<Button onClick={reload}>Thử lại</Button>} />
        )}
        {holidays.state === 'ready' &&
          (list.length === 0 ? (
            <EmptyState title={`Năm ${year} chưa có ngày lễ`} />
          ) : (
            <table aria-label="Ngày lễ" className="w-full table-fixed border-collapse bg-surface text-sm">
              <thead className="bg-bar text-[11px] text-muted">
                <tr className="text-left uppercase [&>th]:px-3 [&>th]:py-2 [&>th]:font-medium">
                  <th className="w-28">Ngày</th>
                  <th className="w-28 max-sm:hidden">Thứ</th>
                  <th>Tên ngày lễ</th>
                  <th className="w-14">
                    <span className="sr-only">Xóa</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {list.map((holiday) => (
                  <tr key={holiday.date} className="h-12 border-b border-line hover:bg-hover">
                    <td className="px-3 tabular-nums">{shortDate(holiday.date)}</td>
                    <td className="px-3 text-secondary max-sm:hidden">{WEEKDAY[weekday(holiday.date)]}</td>
                    <td className="truncate px-3">{holiday.name}</td>
                    <td className="px-2 text-center">
                      <Button
                        variant="icon"
                        size="sm"
                        aria-label={`Xóa ngày ${shortDate(holiday.date)}`}
                        onClick={() => setAsking(holiday)}
                      >
                        <Trash2 className="size-4" aria-hidden />
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ))}
      </section>
      {asking && (
        <Dialog
          open
          onClose={() => setAsking(null)}
          title="Xóa ngày lễ?"
          description={`${shortDate(asking.date)} · ${asking.name}`}
          actions={[
            { label: 'Hủy', autoFocus: true },
            { label: 'Xóa', variant: 'danger', onClick: () => void remove(asking) },
          ]}
        />
      )}
    </SettingsFrame>
  );
}
