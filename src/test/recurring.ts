/** Việc lặp lại mẫu cho test. */
import type { RecurringTask } from '../modules/projects/domain/recurrence';

export const task = (patch: Partial<RecurringTask> = {}): RecurringTask => ({
  id: 'n-viec1',
  name: 'Báo cáo tuần',
  abbr: 'BCT',
  status: 'todo',
  assignee: '',
  description: '',
  start: '2026-12-02',
  end: null,
  itemId: null,
  rule: { unit: 'week', every: 1, monthMode: 'date', weekday: 3, nth: 1 },
  ...patch,
});
