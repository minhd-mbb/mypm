import FullCalendar from '@fullcalendar/react';
import dayGridPlugin from '@fullcalendar/react/daygrid';
import interactionPlugin from '@fullcalendar/react/interaction';
import viLocale from '@fullcalendar/react/locales/vi';
import classicTheme from '@fullcalendar/react/themes/classic';
import { useMemo, useState } from 'react';
import { StatusLegend } from '../components/common';
import { addDays, diffDays } from '../domain/dates';
import { subtreeIds, type Tree } from '../domain/tree';
import { depthOf, STATUS_COLOR, TYPE_LABEL, TYPES, type ItemType } from '../domain/types';
import { useData } from '../store/data';
import { useUi } from '../store/ui';

export default function CalendarView({ tree }: { tree: Tree }) {
  const scopeId = useUi((s) => s.scopeId);
  const openDetail = useUi((s) => s.openDetail);
  const shift = useData((s) => s.shift);
  const setDates = useData((s) => s.setDates);

  const root = scopeId ? tree.byId[scopeId] : undefined;
  // Chỉ lọc được các cấp nằm dưới phạm vi đang chọn.
  const levels = TYPES.slice(root ? depthOf(root.type) + 1 : 1);
  const options: ItemType[] = levels.length ? levels : ['subtask'];
  const [picked, setPicked] = useState<ItemType>('task');
  const level = options.includes(picked) ? picked : options[0];

  const events = useMemo(() => {
    const ids = scopeId && tree.byId[scopeId] ? subtreeIds(tree, scopeId) : Object.keys(tree.byId);
    return ids
      .map((id) => tree.byId[id])
      .filter((n) => n.type === level)
      .map((n) => ({
        id: n.id,
        title: n.name,
        start: n.start,
        end: addDays(n.end, 1), // FullCalendar coi ngày kết thúc là không bao gồm.
        allDay: true,
        display: 'block',
        color: STATUS_COLOR[n.status],
        contrastColor: '#ffffff',
        durationEditable: n.childIds.length === 0,
      }));
  }, [tree, scopeId, level]);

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
      <div className="min-h-0 flex-1 overflow-auto border-t border-slate-200 bg-white p-2 md:p-3 dark:border-slate-800 dark:bg-slate-900">
        <FullCalendar
          plugins={[dayGridPlugin, interactionPlugin, classicTheme]}
          initialView="dayGridMonth"
          locale={viLocale}
          height="100%"
          headerToolbar={{ left: 'title', right: 'today prev,next' }}
          events={events}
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
      </div>
    </div>
  );
}
