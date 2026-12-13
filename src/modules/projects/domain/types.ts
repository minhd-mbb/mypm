export type ItemType = 'space' | 'project' | 'epic' | 'task' | 'subtask';
export type Status = 'todo' | 'in_progress' | 'done' | 'cancelled' | 'pending';
/** Hai trạng thái đặt được trực tiếp ở mục cha; áp cho cả nhánh. */
export type ParentStatus = 'todo' | 'cancelled';

/** Mọi cấp dùng chung một cấu trúc, sau này ánh xạ thẳng sang bảng trong PostgreSQL. */
export interface Item {
  id: string;
  type: ItemType;
  parentId: string | null;
  name: string;
  description: string;
  /** Người phụ trách, gõ tự do; vắng là chưa ghi. */
  assignee?: string;
  /** start, end, status chỉ có ý nghĩa khi mục không có con; mục có con được tính từ con. */
  /** YYYY-MM-DD, không bắt buộc: chưa đặt thì vắng mặt (không để chuỗi rỗng). */
  start?: string;
  end?: string; // tính cả ngày cuối
  status: Status;
  /** % hoàn thành 0–100 của mục không có con; vắng là 0. Đọc qua `progressPercent`. */
  progress?: number;
  /** Cờ ưu tiên; không có nghĩa là tắt. */
  urgent?: boolean;
  /** Mục phải xong trước mục này (cùng cấp); mỗi mục chỉ là "trước" của một mục. */
  predecessorId?: string;
  /** Rank: thứ tự giữa các mục cùng cha (cột `sort_order`). Vắng thì theo thứ tự tạo. */
  rank?: number;
  /** ID số: duy nhất toàn ứng dụng, không cấp lại, không hiển thị. Thiếu thì cấp khi nạp dữ liệu. */
  uid?: number;
  /** Phần chữ của key, chỉ Space và Project. */
  code?: string;
  /** Số của riêng mục dưới cha hiện tại, chỉ Epic trở xuống. */
  no?: number;
  /** Số lớn nhất đã cấp cho con; giữ lại cả khi hết con. */
  lastChildNo?: number;
  /** Space chỉ hiện làm khung cho Project được gán: chỉ đọc. API đặt, không lưu trong database. */
  frame?: boolean;
}

export type Items = Record<string, Item>;

export interface Computed extends Item {
  childIds: string[];
  /** Số mục cuối nhánh (thường là subtask) đã xong / tổng số, không tính mục Cancelled. */
  doneLeaves: number;
  totalLeaves: number;
  /** Tổng (% × số ngày) và tổng số ngày của các mục cuối nhánh được tính, dùng cho % của mục cha. */
  doneWork: number;
  totalWork: number;
  /** Cờ Urgent đang bật và mục chưa Done, chưa Cancelled. */
  urgentShown: boolean;
  /** Số mục ở mọi cấp bên dưới đang hiện Urgent. */
  urgentCount: number;
}

export const TYPES: ItemType[] = ['space', 'project', 'epic', 'task', 'subtask'];

export const TYPE_LABEL: Record<ItemType, string> = {
  space: 'Space',
  project: 'Project',
  epic: 'Epic',
  task: 'Task',
  subtask: 'Subtask',
};

export const STATUSES: Status[] = ['todo', 'in_progress', 'done', 'cancelled', 'pending'];

export const PARENT_STATUSES: readonly ParentStatus[] = ['todo', 'cancelled'];

export const STATUS_LABEL: Record<Status, string> = {
  todo: 'To Do',
  in_progress: 'In Progress',
  done: 'Done',
  cancelled: 'Cancelled',
  pending: 'Hold',
};

/** Mục đã đóng: không còn là việc phải làm. */
export const isClosed = (status: Status): boolean => status === 'done' || status === 'cancelled';

export const depthOf = (type: ItemType) => TYPES.indexOf(type);
export const parentTypeOf = (type: ItemType): ItemType | null => TYPES[depthOf(type) - 1] ?? null;
