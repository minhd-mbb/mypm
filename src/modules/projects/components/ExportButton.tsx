import { Download } from '../../../shared/ui/icons';
import { useState } from 'react';
import type { Row } from 'write-excel-file/browser';
import { todayIso } from '../../../shared/lib/dates';
import { floatMessage } from '../../../shared/lib/floatMessage';
import { ToolbarButton } from '../../../shared/ui/ToolbarButton';
import { Dialog } from '../../../shared/ui/Dialog';
import { COLUMN_WIDTHS, FROZEN_COLUMNS, sheetRows, type ExportRow } from '../domain/exportSheet';
import { holidayDatesForExport } from '../store/holidays';

/** Xuất các dòng đang hiện ra file `.xlsx`, hỏi trước để tránh bấm nhầm. `gantt`: kèm sơ đồ Gantt. */
export function ExportButton({ name, rows, gantt = false }: { name: string; rows: () => ExportRow[]; gantt?: boolean }) {
  const [busy, setBusy] = useState(false);
  /** Các dòng chờ xác nhận, chụp lúc bấm nút. */
  const [asking, setAsking] = useState<ExportRow[] | null>(null);
  const file = () => `mypm-${name}-${todayIso().replaceAll('-', '')}.xlsx`;

  const run = async (list: ExportRow[]) => {
    setBusy(true);
    try {
      // Thư viện chỉ tải khi cần.
      const { default: writeXlsxFile } = await import('write-excel-file/browser');
      const options = gantt ? { today: todayIso(), holidays: await holidayDatesForExport() } : undefined;
      const data = sheetRows(list, options);
      const periods = data[0].length - COLUMN_WIDTHS.length;
      // Mỗi ô của `sheetRows` có `type` khớp `value`, đúng dạng thư viện nhận.
      await writeXlsxFile(data as unknown as Row[], {
        columns: [...COLUMN_WIDTHS, ...Array<number>(periods).fill(7)].map((width) => ({ width })),
        stickyRowsCount: 1,
        stickyColumnsCount: FROZEN_COLUMNS,
      }).toFile(file());
    } catch (error) {
      console.warn('Không xuất được file Excel.', error);
      floatMessage.show({ content: 'Không xuất được file Excel.', highlight: 'error', timeout: 5 });
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <ToolbarButton icon={<Download className="size-3.5" aria-hidden />} loading={busy} onClick={() => setAsking(rows())}>
        Xuất Excel
      </ToolbarButton>
      {asking && (
        <Dialog
          open
          onClose={() => setAsking(null)}
          title="Xuất file Excel?"
          description={`${asking.length} dòng đang hiện sẽ được tải về dưới tên ${file()}.`}
          actions={[
            { label: 'Hủy', autoFocus: true },
            { label: 'Xuất', variant: 'primary', onClick: () => void run(asking) },
          ]}
        />
      )}
    </>
  );
}
