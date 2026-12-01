import FullCalendar from '@fullcalendar/react';
import dayGridPlugin from '@fullcalendar/react/daygrid';
import viLocale from '@fullcalendar/react/locales/vi';
import classicTheme from '@fullcalendar/react/themes/classic';
import { StatusLegend } from '../components/common';

/** Lưới tháng chưa hiện công việc: dành cho công việc lặp lại làm sau. */
export default function CalendarView() {
  return (
    <div className="flex h-full flex-col">
      <div className="flex shrink-0 flex-wrap items-center justify-end gap-2 px-3 py-2">
        <StatusLegend />
      </div>
      <div className="min-h-0 flex-1 overflow-auto border-t border-slate-200 bg-white p-2 md:p-3 dark:border-slate-800 dark:bg-slate-900">
        <FullCalendar
          plugins={[dayGridPlugin, classicTheme]}
          initialView="dayGridMonth"
          locale={viLocale}
          height="100%"
          headerToolbar={{ left: 'title', right: 'today prev,next' }}
        />
      </div>
    </div>
  );
}
