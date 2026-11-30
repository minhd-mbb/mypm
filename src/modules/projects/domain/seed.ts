import { addDays, diffDays } from '../../../shared/lib/dates';
import { assignIdentity } from './identity';
import type { Item, Items, ItemType, Status } from './types';

export const SEED_START = '2026-09-01';
export const SEED_END = '2026-11-30';
/** Mốc cố định để chia trạng thái, giúp dữ liệu seed không đổi theo ngày chạy. */
const STATUS_REFERENCE = '2026-10-31';

const SPACES = [
  {
    name: 'Công việc',
    projects: [
      { name: 'Cổng khách hàng', epics: ['Đăng ký tài khoản', 'Bảng điều khiển', 'Thanh toán'] },
      { name: 'Ứng dụng nội bộ', epics: ['Quản lý nghỉ phép', 'Báo cáo tuần', 'Thông báo'] },
    ],
  },
  {
    name: 'Cá nhân',
    projects: [
      { name: 'Sửa nhà', epics: ['Phòng khách', 'Nhà bếp', 'Ban công'] },
      { name: 'Học tiếng Nhật', epics: ['Từ vựng N4', 'Ngữ pháp N4', 'Luyện nghe'] },
    ],
  },
];
const TASKS = ['Khảo sát', 'Lập kế hoạch', 'Triển khai', 'Kiểm tra', 'Hoàn thiện'];
const SUBTASKS = ['Chuẩn bị', 'Thực hiện', 'Rà soát', 'Chốt kết quả'];

/** Bộ sinh số ngẫu nhiên mulberry32: cùng seed cho cùng kết quả. */
function randomFrom(seed: number) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function createSeed(seed = 2026): Items {
  const rand = randomFrom(seed);
  const int = (min: number, max: number) => min + Math.floor(rand() * (max - min + 1));
  /** Khoảng ngẫu nhiên dài minLen..maxLen ngày nằm trong [from, to]. */
  const window = (from: string, to: string, minLen: number, maxLen: number) => {
    const span = diffDays(from, to) + 1;
    const len = Math.min(span, int(minLen, maxLen));
    const start = addDays(from, int(0, span - len));
    return { start, end: addDays(start, len - 1) };
  };

  const items: Items = {};
  const add = (id: string, type: ItemType, parentId: string | null, name: string, extra: Partial<Item> = {}) => {
    items[id] = {
      id,
      type,
      parentId,
      name,
      description: '',
      start: SEED_START,
      end: SEED_START,
      status: 'todo',
      ...extra,
    };
  };

  const statusFor = (start: string, end: string): Status => {
    if (end < STATUS_REFERENCE) return rand() < 0.9 ? 'done' : 'in_progress';
    if (start > STATUS_REFERENCE) return rand() < 0.9 ? 'todo' : 'in_progress';
    return rand() < 0.75 ? 'in_progress' : 'done';
  };

  SPACES.forEach((space, s) => {
    const spaceId = `s${s + 1}`;
    add(spaceId, 'space', null, space.name);
    space.projects.forEach((project, p) => {
      const projectId = `${spaceId}-p${p + 1}`;
      add(projectId, 'project', spaceId, project.name);
      project.epics.forEach((epic, e) => {
        const epicId = `${projectId}-e${e + 1}`;
        add(epicId, 'epic', projectId, epic);
        const epicWindow = window(SEED_START, SEED_END, 30, 55);
        TASKS.forEach((task, t) => {
          const taskId = `${epicId}-t${t + 1}`;
          const taskName = `${task} ${epic.charAt(0).toLowerCase()}${epic.slice(1)}`;
          add(taskId, 'task', epicId, taskName);
          const taskWindow = window(epicWindow.start, epicWindow.end, 12, 20);
          SUBTASKS.forEach((subtask, u) => {
            const dates = window(taskWindow.start, taskWindow.end, 2, 10);
            add(`${taskId}-u${u + 1}`, 'subtask', taskId, `${subtask}: ${taskName}`, {
              ...dates,
              status: statusFor(dates.start, dates.end),
            });
          });
        });
      });
    });
  });
  addSamples(items);
  return assignIdentity(items).items;
}

/** Gán cố định sau khi sinh, không dùng bộ ngẫu nhiên, để ngày của dữ liệu giữ nguyên. */
function addSamples(items: Items) {
  const patch = (id: string, change: Partial<Item>) => {
    items[id] = { ...items[id], ...change };
  };
  for (let u = 1; u <= SUBTASKS.length; u++) {
    patch(`s1-p1-e1-t5-u${u}`, { status: 'cancelled' });
    patch(`s1-p1-e2-t4-u${u}`, { status: 'pending' });
  }
  patch('s1-p1-e1-t3-u2', { status: 'todo', urgent: true });
  patch('s1-p1-e1-t3-u3', { status: 'in_progress', urgent: true });
  // Mục đang làm có % dở dang, gán xoay vòng.
  const parents = new Set(Object.values(items).map((item) => item.parentId));
  Object.values(items)
    .filter((item) => item.status === 'in_progress' && !parents.has(item.id))
    .forEach((item, index) => patch(item.id, { progress: [20, 40, 60, 80][index % 4] }));
}
