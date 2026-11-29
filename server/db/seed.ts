import { count, sql } from 'drizzle-orm';
import { TYPES, type Items, type ItemType } from '../../src/modules/projects/domain/types';
import type { Database } from './client';
import { itemToRow } from './rows';
import { items as itemsTable, retiredCodes } from './schema';

const BATCH = 500;
const depth = (type: string) => TYPES.indexOf(type as ItemType);

/** Nạp dữ liệu mẫu trong một transaction. `reset`: xóa dữ liệu đang có trước khi nạp. */
export async function seedDatabase(db: Database, items: Items, { reset }: { reset: boolean }): Promise<number> {
  const rows = Object.values(items)
    .map(itemToRow)
    // Cha phải có trước con (khóa ngoại); `sortOrder` vẫn là thứ tự gốc.
    .sort((a, b) => depth(a.type) - depth(b.type));
  const lastUid = rows.reduce((max, row) => Math.max(max, row.uid ?? 0), 0);

  await db.transaction(async (tx) => {
    const [{ existing }] = await tx.select({ existing: count() }).from(itemsTable);
    if (reset) {
      await tx.delete(itemsTable);
      await tx.delete(retiredCodes);
    } else {
      // Không reset thì không xóa gì: key đã bỏ cũng là dữ liệu.
      const [{ retired }] = await tx.select({ retired: count() }).from(retiredCodes);
      if (existing > 0 || retired > 0) {
        throw new Error(
          'Database đã có dữ liệu nên không nạp đè. Trên database local có thể thêm --reset để xóa và nạp lại.',
        );
      }
    }
    for (let from = 0; from < rows.length; from += BATCH) {
      await tx.insert(itemsTable).values(rows.slice(from, from + BATCH));
    }
    // ID cấp sau này phải lớn hơn mọi ID vừa nạp.
    await tx.execute(sql`select setval(pg_get_serial_sequence('items', 'uid'), ${lastUid}::bigint)`);
  });
  return rows.length;
}
