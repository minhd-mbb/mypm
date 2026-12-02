import { useEffect } from 'react';
import { useCheckins } from './checkins';

/** Giữ số check-in hôm nay đúng: tải khi gắn, khi tab hiện lại, và đặt lại rồi tải khi qua nửa đêm giờ máy. */
export function useCheckinToday(): void {
  useEffect(() => {
    const { loadToday, clear } = useCheckins.getState();
    void loadToday();

    let timer: ReturnType<typeof setTimeout>;
    const scheduleMidnight = () => {
      // 0 giờ 0 phút 1 giây của ngày kế tiếp theo giờ máy.
      const next = new Date();
      next.setHours(24, 0, 1, 0);
      timer = setTimeout(() => {
        clear();
        void loadToday();
        scheduleMidnight();
      }, next.getTime() - Date.now());
    };
    scheduleMidnight();

    const onVisible = () => {
      if (document.visibilityState === 'visible') void loadToday();
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      clearTimeout(timer);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, []);
}
