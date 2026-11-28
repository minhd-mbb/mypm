export type ItemType = 'space' | 'project' | 'epic' | 'task' | 'subtask';
export type Status = 'todo' | 'in_progress' | 'done';

/** Mọi cấp dùng chung một cấu trúc, sau này ánh xạ thẳng sang bảng trong PostgreSQL. */
export interface Item {
  id: string;
  type: ItemType;
  parentId: string | null;
  name: string;
  description: string;
  /** start, end, status chỉ có ý nghĩa khi mục không có con; mục có con được tính từ con. */
  start: string; // YYYY-MM-DD
  end: string; // YYYY-MM-DD, tính cả ngày cuối
  status: Status;
}

export type Items = Record<string, Item>;

export interface Computed extends Item {
  childIds: string[];
  /** Số mục cuối nhánh (thường là subtask) đã xong / tổng số. */
  doneLeaves: number;
  totalLeaves: number;
}

export const TYPES: ItemType[] = ['space', 'project', 'epic', 'task', 'subtask'];

export const TYPE_LABEL: Record<ItemType, string> = {
  space: 'Space',
  project: 'Project',
  epic: 'Epic',
  task: 'Task',
  subtask: 'Subtask',
};

export const STATUSES: Status[] = ['todo', 'in_progress', 'done'];

export const STATUS_LABEL: Record<Status, string> = {
  todo: 'Chưa làm',
  in_progress: 'Đang làm',
  done: 'Hoàn thành',
};

export const STATUS_COLOR: Record<Status, string> = {
  todo: '#64748b',
  in_progress: '#2563eb',
  done: '#15803d',
};

export const depthOf = (type: ItemType) => TYPES.indexOf(type);
export const parentTypeOf = (type: ItemType): ItemType | null => TYPES[depthOf(type) - 1] ?? null;
