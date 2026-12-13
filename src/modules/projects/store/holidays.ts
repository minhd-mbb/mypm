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
