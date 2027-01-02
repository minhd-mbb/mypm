/** Các lần check-in của một kỳ, cho Báo cáo và màn Hôm nay. Đọc khi đổi kỳ và khi tab hiện lại; phản hồi của kỳ cũ bị bỏ. */
import { useCallback, useEffect, useRef, useState } from 'react';
import { localDayStartIso } from '../../../shared/lib/dates';
import type { CheckInRow } from '../domain/checkin';
import { fetchCheckInRange } from '../sync/checkinApi';

interface Loaded {
  /** Kỳ mà dữ liệu thuộc về. */
  key: string;
  rows: CheckInRow[];
  truncated: boolean;
  error: boolean;
}

const EMPTY: Loaded = { key: '', rows: [], truncated: false, error: false };

/** `first`: ngày đầu kỳ; `after`: ngày ngay sau kỳ (YYYY-MM-DD, giờ máy). */
export function useCheckInRows(first: string, after: string) {
  const key = `${first}/${after}`;
  const [loaded, setLoaded] = useState<Loaded>(EMPTY);
  const latest = useRef(0);

  const load = useCallback(async () => {
    const request = ++latest.current;
    try {
      const result = await fetchCheckInRange(localDayStartIso(first), localDayStartIso(after));
      if (request === latest.current) setLoaded({ key, ...result, error: false });
    } catch (error) {
      console.warn('Không tải được báo cáo check-in.', error);
      // Đọc lại cùng kỳ mà lỗi thì giữ số đang hiện.
      if (request === latest.current) {
        setLoaded((old) => (old.key === key && !old.error ? old : { ...EMPTY, key, error: true }));
      }
    }
  }, [key, first, after]);

  useEffect(() => {
    void load();
    const onVisible = () => {
      if (document.visibilityState === 'visible') void load();
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => document.removeEventListener('visibilitychange', onVisible);
  }, [load]);

  const current = loaded.key === key ? loaded : EMPTY;
  return {
    rows: current.rows,
    truncated: current.truncated,
    state: current === EMPTY ? ('loading' as const) : current.error ? ('error' as const) : ('ready' as const),
    reload: () => {
      setLoaded(EMPTY);
      void load();
    },
  };
}
