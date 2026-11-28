import FullCalendar from '@fullcalendar/react';
import dayGridPlugin from '@fullcalendar/react/daygrid';
import interactionPlugin from '@fullcalendar/react/interaction';
import viLocale from '@fullcalendar/react/locales/vi';
import classicTheme from '@fullcalendar/react/themes/classic';
import { Flame } from 'lucide-react';
import { useMemo, useState } from 'react';
import { StatusIcon, StatusLegend, statusSummary } from '../components/common';
import { FilterArea } from '../components/FilterArea';
import { addDays, diffDays } from '../../../shared/lib/dates';
import { filterTree } from '../domain/filter';
import { subtreeIds, type Tree } from '../domain/tree';
import { depthOf, TYPE_LABEL, TYPES, type ItemType, type Status } from '../domain/types';
import { useData } from '../store/data';
import { useProjectRoute } from '../routing';
import { useProjectsUi } from '../store/ui';
import { markClass, statusVar } from './appearance';

export default function CalendarView({ tree }: { tree: Tree }) {
  const { scopeId, openDetail } = useProjectRoute();
  const shift = useData((s) => s.shift);
  const setDates = useData((s) => s.setDates);

  const root = scopeId ? tree.byId[scopeId] : undefined;
  // Chỉ lọc được các cấp nằm dưới phạm vi đang chọn.
  const levels = TYPES.slice(root ? depthOf(root.type) + 1 : 1);
  const options: ItemType[] = levels.length ? levels : ['subtask'];
  const [picked, setPicked] = useState<ItemType>('task');
  const level = options.includes(picked) ? picked : options[0];
  const filter = useProjectsUi((s) => s.filter);
  const found = useMemo(
    () => filterTree(tree, scopeId && tree.byId[scopeId] ? [scopeId] : tree.rootIds, filter),
    [tree, scopeId, filter],
  );

  const events = useMemo(() => {
    const ids = scopeId && tree.byId[scopeId] ? subtreeIds(tree, scopeId) : Object.keys(tree.byId);
    return ids
      .map((id) => tree.byId[id])
      // Lịch không hiện cấp cha: chỉ mục khớp ở cấp đang chọn.
      .filter((n) => n.type === level && (!found || found.matched.has(n.id)))
      .map((n) => ({
        id: n.id,
        title: n.name,
        start: n.start,
        end: addDays(n.end, 1), // FullCalendar coi ngày kết thúc là không bao gồm.
        allDay: true,
        display: 'block',
        color: statusVar(n.status, 'bg'),
        contrastColor: statusVar(n.status, 'text'),
        className: `mark-event ${markClass(n, !!found)}`,
        extendedProps: { status: n.status, urgent: n.urgentShown, summary: statusSummary(n) },
      }));
  }, [tree, scopeId, level, found]);

  return (
    <div className="flex h-full flex-col">
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 px-3 py-2">
        <label className="flex items-center gap-2 text-sm text-slate-500 dark:text-slate-400">
          Hiển thị cấp
          <select className="field" value={level} onChange={(e) => setPicked(e.target.value as ItemType)}>
            {options.map((l) => (
              <option key={l} value={l}>
                {TYPE_LABEL[l]}
              </option>
            ))}
          </select>
        </label>
        <StatusLegend />
      </div>
      <FilterArea
        empty={!!found && found.matched.size === 0}
        className="overflow-auto border-t border-slate-200 bg-white p-2 md:p-3 dark:border-slate-800 dark:bg-slate-900"
      >
        <FullCalendar
          plugins={[dayGridPlugin, interactionPlugin, classicTheme]}
          initialView="dayGridMonth"
          locale={viLocale}
          height="100%"
          headerToolbar={{ left: 'title', right: 'today prev,next' }}
          events={events}
          eventContent={(info) => {
            const { status, urgent, summary } = info.event.extendedProps as {
              status: Status;
              urgent: boolean;
              summary: string;
            };
            return (
              <span className="flex min-w-0 items-center gap-1 px-1">
                {urgent && <Flame className="size-3.5 shrink-0 text-(--color-flag-urgent-border)" aria-hidden />}
                <StatusIcon status={status} decorative />
                <span className="truncate">{info.event.title}</span>
                <span className="sr-only">, {summary}</span>
              </span>
            );
          }}
          editable
          eventResizableFromStart
          dayMaxEvents
          eventClick={(info) => openDetail(info.event.id)}
          eventDrop={(info) => {
            const node = tree.byId[info.event.id];
            shift(node.id, diffDays(node.start, info.event.startStr));
          }}
          eventResize={(info) => {
            const { id, startStr, endStr } = info.event;
            setDates(id, startStr, endStr ? addDays(endStr, -1) : startStr);
          }}
        />
      </FilterArea>
    </div>
  );
}
