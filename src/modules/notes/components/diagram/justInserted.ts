import type { Diagram } from '../../domain/diagram';

/** Biểu đồ vừa chèn thì khung mở ngay ở trạng thái sửa. */
export const justInserted = new WeakSet<Diagram>();
