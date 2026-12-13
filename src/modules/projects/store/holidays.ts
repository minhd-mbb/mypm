import { useEffect, useState } from 'react';
import { floatMessage } from '../../../shared/lib/floatMessage';
import { fetchHolidayDates } from '../sync/holidayApi';

/** Ngày lễ cho file xuất. Không tải được thì vẫn xuất, chỉ báo một câu. */
export async function holidayDatesForExport(): Promise<Set<string>> {
  try {
    return await fetchHolidayDates();
  } catch (error) {
    console.warn('Không tải được ngày lễ.', error);
    floatMessage.show({ content: 'Không tải được ngày lễ nên file không đánh dấu ngày lễ.', highlight: 'warning', timeout: 5 });
    return new Set();
  }
}

/** Ngày lễ cho màn hình; `null` khi đang tải. Không tải được thì coi như không có ngày lễ và báo một câu. */
export function useHolidayDates(): ReadonlySet<string> | null {
  const [dates, setDates] = useState<ReadonlySet<string> | null>(null);
  useEffect(() => {
    let active = true;
    fetchHolidayDates()
      .catch((error) => {
        console.warn('Không tải được ngày lễ.', error);
        floatMessage.show({ content: 'Không tải được ngày lễ nên số ngày làm việc chưa trừ ngày lễ.', highlight: 'warning', timeout: 5 });
        return new Set<string>();
      })
      .then((loaded) => active && setDates(loaded));
    return () => {
      active = false;
    };
  }, []);
  return dates;
}
