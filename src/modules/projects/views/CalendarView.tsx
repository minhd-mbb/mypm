import { toCssPx } from '../../../shared/lib/display';
import FullCalendar, { type CalendarRef } from '@fullcalendar/react';
import dayGridPlugin from '@fullcalendar/react/daygrid';
import interactionPlugin from '@fullcalendar/react/interaction';
import viLocale from '@fullcalendar/react/locales/vi';
import classicTheme from '@fullcalendar/react/themes/classic';
import { useMemo, useRef, useState, type PointerEvent, type RefObject } from 'react';
import { formatDate, formatShort, isoOfLocalDate, todayIso, weekday } from '../../../shared/lib/dates';
import { Button } from '../../../shared/ui/Button';
import { ChevronLeft, ChevronRight } from '../../../shared/ui/icons';
import { ToolbarButton } from '../../../shared/ui/ToolbarButton';
import { Tooltip } from '../../../shared/ui/Tooltip';
import { floatMessage } from '../../../shared/lib/floatMessage';
import { EmptyState } from '../../../shared/ui/EmptyState';
import { SegmentedControl } from '../../../shared/ui/SegmentedControl';
import { rowTone, StatusIcon, StatusLegend, TypeBadge } from '../components/common';
import { weekWindow } from '../components/RecurringWeek';
import { isFiltering, matchesFilter } from '../domain/filter';
import { endMoveProblem, subtreeIds, type Tree } from '../domain/tree';
import { STATUS_LABEL, TYPE_LABEL, type Computed } from '../domain/types';
import { useProjectRoute } from '../routing';
import { useData } from '../store/data';
import { useRightsOf } from '../store/rights';
import { useProjectsUi } from '../store/ui';
import { useFlip } from './useFlip';

type Mode = 'month' | 'week';

/** Số badge nhiều nhất trong một ô trước khi gom thành "+n". */
const MAX_PER_DAY = 4;
const WEEKDAY_SHORT = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];

type Due = Computed & { end: string };

const summary = (node: Due) => `${TYPE_LABEL[node.type]} ${node.name}, ${STATUS_LABEL[node.status]}, hạn ${formatDate(node.end)}`;
const FOCUS =
  'focus-visible:ring-2 focus-visible:ring-offset-1 focus-visible:ring-focus focus-visible:ring-offset-surface focus-visible:outline-none';

/** Con trỏ đi quá khoảng này mới coi là kéo. */
const DRAG_START = 5;

/** Đổi hạn do kéo thả; trả `false` và báo khi không đổi được. */
function useMoveEnd() {
  const moveEnd = useData((s) => s.moveEnd);
  return (node: Due, end: string): boolean => {
    const problem = endMoveProblem(node, end);
    if (problem) floatMessage.show({ content: problem, highlight: 'warning', timeout: 5 });
    else if (end !== node.end) moveEnd(node.id, end);
    return !problem;
  };
}

/** Lịch hạn chót: ngày kết thúc của node đang chọn và mọi cấp dưới. Bấm thì mở Chi tiết, kéo thì đổi hạn. */
export default function CalendarView({ tree }: { tree: Tree }) {
  const [mode, setMode] = useState<Mode>('month');
  const { scopeId, itemId, openDetail } = useProjectRoute();
  const calendar = useRef<CalendarRef>(null);
  const [title, setTitle] = useState('');
  const filter = useProjectsUi((s) => s.filter);

  const due = useMemo(() => {
    const roots = scopeId && tree.byId[scopeId] ? [scopeId] : tree.rootIds;
    const filtering = isFiltering(filter);
    return roots
      .flatMap((root) => subtreeIds(tree, root))
      .map((id) => tree.byId[id])
      .filter((node): node is Due => !!node.end && (!filtering || matchesFilter(node, filter)));
  }, [tree, scopeId, filter]);

  return (
    <div className="flex h-full flex-col">
      <div className="ui-view-toolbar flex shrink-0 flex-wrap items-center gap-2 px-3 py-2">
        <SegmentedControl<Mode>
          variant="toolbar"
          label="Kiểu xem Lịch"
          value={mode}
          options={[
            { value: 'month', label: 'Tháng' },
            { value: 'week', label: 'Tuần' },
          ]}
          onChange={setMode}
        />
        {/* Khung tuần cố định quanh hôm nay, nên chỉ dạng Tháng mới chuyển tới lui. */}
        {mode === 'month' && (
          <>
            <h2 className="calendar-title px-1 text-sm font-semibold">{title}</h2>
            <ToolbarButton onClick={() => calendar.current?.getApi().today()}>Hôm nay</ToolbarButton>
            <Tooltip content="Tháng trước">
              <ToolbarButton
                aria-label="Tháng trước"
                icon={<ChevronLeft className="size-4" />}
                onClick={() => calendar.current?.getApi().prev()}
              />
            </Tooltip>
            <Tooltip content="Tháng sau">
              <ToolbarButton
                aria-label="Tháng sau"
                icon={<ChevronRight className="size-4" />}
                onClick={() => calendar.current?.getApi().next()}
              />
            </Tooltip>
          </>
        )}
        <div className="ml-auto">
          <StatusLegend />
        </div>
      </div>
      {mode === 'month' ? (
        <Month due={due} itemId={itemId} onOpen={openDetail} calendar={calendar} onTitle={setTitle} />
      ) : (
        <Week due={due} itemId={itemId} onOpen={openDetail} />
      )}
    </div>
  );
}

interface Props {
  due: readonly Due[];
  /** Mục đang xem ở khung chi tiết. */
  itemId: string | null;
  onOpen: (id: string) => void;
}

interface MonthProps extends Props {
  calendar: RefObject<CalendarRef | null>;
  onTitle: (title: string) => void;
}

function Month({ due, itemId, onOpen, calendar, onTitle }: MonthProps) {
  const rightsOf = useRightsOf();
  const move = useMoveEnd();
  const events = useMemo(
    () =>
      due.map((node) => ({
        id: node.id,
        title: node.name,
        start: node.end,
        allDay: true,
        editable: rightsOf(node.id).edit,
      })),
    [due, rightsOf],
  );
  const byId = useMemo(() => new Map(due.map((node) => [node.id, node])), [due]);

  return (
    <div className="min-h-0 flex-1 overflow-auto border-t border-line bg-surface">
      <FullCalendar
        ref={calendar}
        plugins={[dayGridPlugin, interactionPlugin, classicTheme]}
        // Chỉ dời ngày, không kéo dài: hạn chót là một ngày.
        eventDurationEditable={false}
        dragRevertDuration={300}
        eventDrop={({ event, revert }) => {
          const node = byId.get(event.id);
          if (!node || !event.start || !move(node, isoOfLocalDate(event.start))) revert();
        }}
        initialView="dayGridMonth"
        locale={viLocale}
        height="100%"
        // Tên tháng và nút chuyển nằm ở hàng công cụ của view.
        headerToolbar={false}
        datesSet={({ view }) => onTitle(view.title)}
        events={events}
        dayMaxEvents={MAX_PER_DAY}
        eventColor="transparent"
        eventContent={({ event }) => {
          const node = byId.get(event.id);
          if (!node) return true;
          return (
            <Tooltip content={summary(node)}>
              <button
                type="button"
                data-end={node.id}
                aria-label={summary(node)}
                aria-current={node.id === itemId ? 'true' : undefined}
                className={`status-${node.status} block w-full min-w-0 cursor-pointer rounded border-l-4 border-(--st-border) bg-hover px-1 text-left text-xs text-ink ${FOCUS} ${rowTone(node).row} ${node.id === itemId ? 'outline-2 outline-primary' : ''}`}
                onClick={() => onOpen(node.id)}
              >
                {/* Tên tối đa hai dòng; dòng sau dùng cả bề rộng dưới icon và nhãn cấp. */}
                <span className="line-clamp-2 min-w-0 break-words [&>*]:align-middle [&>*:not(:last-child)]:mr-1">
                  {/* Trạng thái không chỉ bằng màu: mỗi trạng thái một hình. */}
                  <StatusIcon status={node.status} decorative />
                  {node.type !== 'subtask' && <TypeBadge type={node.type} compact />}
                  <wbr />
                  <span className={rowTone(node).name}>{node.name}</span>
                </span>
              </button>
            </Tooltip>
          );
        }}
      />
    </div>
  );
}

/** Ngày chạy ngang như Recurring dạng Tuần; bên trái là các mục có hạn trong khung. */
function Week({ due, itemId, onOpen }: Props) {
  const today = todayIso();
  const days = useMemo(() => weekWindow(today), [today]);
  const rows = useMemo(
    () =>
      due
        .filter((node) => node.end >= days[0] && node.end <= days[days.length - 1])
        .sort((a, b) => a.end.localeCompare(b.end) || a.name.localeCompare(b.name, 'vi') || a.id.localeCompare(b.id)),
    [due, days],
  );
  const rightsOf = useRightsOf();
  const move = useMoveEnd();
  const table = useRef<HTMLTableElement>(null);
  const press = useRef<{ id: string; x: number; moved: boolean } | null>(null);
  const [drag, setDrag] = useState<{ id: string; dx: number; over: string | null } | null>(null);
  /** Kéo xong thì trình duyệt còn phát một lần bấm: bỏ qua. */
  const dragged = useRef(false);
  // Đổi hạn thì hàng đổi chỗ theo thứ tự ngày: cho trượt thay vì nhảy.
  useFlip(table, null);

  const dayAt = (x: number): string | null => {
    for (const el of table.current?.querySelectorAll<HTMLElement>('th[data-day]') ?? []) {
      const { left, right } = el.getBoundingClientRect();
      if (x >= left && x < right) return el.dataset.day!;
    }
    return null;
  };
  const cancel = () => {
    press.current = null;
    setDrag(null);
  };
  const dragProps = (node: Due) => ({
    onPointerDown: (e: PointerEvent<HTMLButtonElement>) => {
      dragged.current = false;
      // Cảm ứng để trình duyệt cuộn bình thường.
      if (e.pointerType === 'touch' || e.button !== 0 || !rightsOf(node.id).edit) return;
      e.preventDefault();
      e.currentTarget.setPointerCapture(e.pointerId);
      press.current = { id: node.id, x: e.clientX, moved: false };
    },
    onPointerMove: (e: PointerEvent) => {
      const start = press.current;
      if (start?.id !== node.id) return;
      const dx = e.clientX - start.x;
      if (!start.moved && Math.abs(dx) < DRAG_START) return;
      start.moved = true;
      setDrag({ id: node.id, dx, over: dayAt(e.clientX) });
    },
    onPointerUp: (e: PointerEvent) => {
      const start = press.current;
      if (start?.id !== node.id) return;
      const day = dayAt(e.clientX);
      cancel();
      if (!start.moved) return;
      dragged.current = true;
      if (day) move(node, day);
    },
    onPointerCancel: cancel,
    onClick: () => {
      if (!dragged.current) onOpen(node.id);
      dragged.current = false;
    },
  });
  const cellTone = (day: string) =>
    day < today ? 'bg-page' : day === today ? 'bg-surface border-x border-x-primary' : 'bg-surface border-x border-x-line';

  return (
    <div className="min-h-0 flex-1 overflow-auto border-t border-line bg-surface">
      {rows.length === 0 ? (
        <EmptyState title="Không có mục nào đến hạn" description={`Từ ${formatShort(days[0])} tới ${formatShort(days[days.length - 1])}.`} />
      ) : (
        <table ref={table} className="w-max min-w-full table-fixed border-collapse text-sm">
          <thead className="sticky top-0 z-20">
            <tr className="text-center text-[11px] text-secondary">
              <th scope="col" className="sticky left-0 z-30 w-56 bg-surface px-3 py-2 text-left font-medium uppercase">
                Công việc
              </th>
              {days.map((day) => (
                <th key={day} scope="col" data-day={day} className={`w-14 py-1.5 font-medium ${cellTone(day)} ${day === today ? 'text-ink' : ''}`}>
                  <span className="block">{WEEKDAY_SHORT[weekday(day)]}</span>
                  <span className="block tabular-nums">{`${day.slice(8)}/${day.slice(5, 7)}`}</span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((node) => (
              <tr key={node.id} data-card={node.id} aria-current={node.id === itemId ? 'true' : undefined} className="h-10 border-t border-line">
                <th
                  scope="row"
                  className={`sticky left-0 z-10 bg-surface px-2 text-left font-normal ${rowTone(node).row} ${node.id === itemId ? 'bg-selected/25! shadow-[inset_3px_0_0_0_var(--color-primary)]' : ''}`}
                >
                  <Button
                    variant="ghost"
                    size="sm"
                    className="w-56 max-w-full justify-start! gap-2"
                    onClick={() => onOpen(node.id)}
                  >
                    <TypeBadge type={node.type} />
                    <span className={`truncate ${rowTone(node).name}`}>{node.name}</span>
                  </Button>
                </th>
                {days.map((day) => (
                  <td
                    key={day}
                    data-day={day}
                    className={`text-center ${cellTone(day)} ${drag?.id === node.id && drag.over === day ? 'bg-selected!' : ''}`}
                  >
                    {node.end === day && (
                      <Tooltip content={summary(node)}>
                        <button
                          type="button"
                          data-end={node.id}
                          aria-label={summary(node)}
                          className={`inline-flex size-5 items-center justify-center rounded-full bg-surface align-middle ${FOCUS} ${
                            rightsOf(node.id).edit ? 'cursor-grab' : 'cursor-pointer'
                          } ${drag?.id === node.id ? 'relative z-20 cursor-grabbing! shadow-lg' : 'transition-transform duration-200'}`}
                          style={drag?.id === node.id ? { transform: `translateX(${toCssPx(drag.dx)}px) scale(1.25)` } : undefined}
                          {...dragProps(node)}
                        >
                          <StatusIcon status={node.status} size="md" decorative />
                        </button>
                      </Tooltip>
                    )}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
