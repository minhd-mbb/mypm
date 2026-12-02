import { sql } from 'drizzle-orm';
import type { Database } from '../db/client';

/**
 * Toàn bộ mục dưới dạng chuỗi JSON do PostgreSQL đóng gói, để Worker chuyển nguyên chuỗi (đọc theo
 * từng dòng rồi đóng gói lại vượt giới hạn CPU, xem kết quả đo giai đoạn 0).
 * Trường tùy chọn không có giá trị thì vắng, đúng kiểu `Item`; `parentId` luôn có.
 */
export async function readItemsJson(db: Database): Promise<string> {
  const [row] = await db.execute<{ items: string }>(sql`
    select coalesce(
      json_agg(
        jsonb_build_object(
          'uid', uid, 'id', id, 'type', type, 'parentId', parent_id, 'name', name,
          'description', description, 'start', start_date, 'end', end_date, 'status', status
        ) || jsonb_strip_nulls(jsonb_build_object(
          'urgent', nullif(urgent, false), 'progress', nullif(progress, 0), 'assignee', nullif(assignee, ''),
          'code', code, 'no', no, 'lastChildNo', last_child_no
        ))
        order by sort_order, uid
      ),
      '[]'
    )::text as items
    from items`);
  return row.items;
}
