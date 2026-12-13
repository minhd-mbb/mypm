// @vitest-environment node
import { describe, expect, it } from 'vitest';
import writeXlsxFile from 'write-excel-file/node';
import { sheetRows } from './exportSheet';
import { createSeed } from './seed';
import { buildTree, subtreeIds } from './tree';

describe('file Excel thật', () => {
  it('thư viện ghi được dữ liệu của sheetRows, gồm cột Gantt', async () => {
    const tree = buildTree(createSeed());
    const rows = subtreeIds(tree, 's1-p1').map((id, i) => ({ node: tree.byId[id], depth: 0, no: String(i + 1) }));
    const data = sheetRows(rows, { today: '2026-10-06', holidays: new Set() });
    const buffer = await writeXlsxFile(data as unknown as Parameters<typeof writeXlsxFile>[0] as never, {
      stickyRowsCount: 1,
      stickyColumnsCount: 3,
    }).toBuffer();
    // File xlsx là gói zip.
    expect(buffer.subarray(0, 2).toString()).toBe('PK');
  });
});
