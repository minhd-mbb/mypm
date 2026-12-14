/**
 * CHÍNH SÁCH GHI DỮ LIỆU phía giao diện: khi nào gửi. Tài liệu: docs/DATA_WRITE_POLICY.md.
 * Xử lý xung đột nằm ở `server/write/policy.ts`.
 */
import type { Change } from '../domain/changes';

/** Tự lưu sau khi không thao tác thêm khoảng này… */
export const SAVE_IDLE_MS = 5000;
/** …nhưng thay đổi cũ nhất không chờ quá khoảng này. */
export const SAVE_MAX_MS = 30000;
/** Thao tác trên Mindmap chờ lâu hơn để gõ xong node mới rồi gửi một lần… */
export const MINDMAP_IDLE_MS = 15000;
/** …nhưng thay đổi cũ nhất không chờ quá khoảng này. */
export const MINDMAP_MAX_MS = 60000;
/** View Excel giữ bản nháp: tự lưu sau khoảng này kể từ thay đổi đầu tiên chưa lưu, nếu chưa bấm Save. */
export const SHEET_AUTOSAVE_MS = 60000;
/** Hết giờ chờ một lượt gọi API. */
export const REQUEST_TIMEOUT_MS = 15000;
/** Trình duyệt chỉ cho gửi tiếp khi đóng trang với thân dưới 64 KB. */
export const KEEPALIVE_MAX_BYTES = 60000;

/** Tên, mô tả, Assignee được lưu khi người dùng bấm Save, nên gửi ngay. */
export const isTextChange = (change: Change): boolean =>
  change.op === 'patch' && ['name', 'description', 'assignee'].some((field) => field in change.fields);
