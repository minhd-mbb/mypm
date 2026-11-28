import { useEffect, useState } from 'react';
import { useData } from '../store/data';
import { fetchTarget } from './api';

/** Tên database API đang dùng, đặt ngay trước số phiên bản. */
export function DbTarget() {
  const [target, setTarget] = useState<string | null>(null);
  const ready = useData((s) => s.loadState === 'ready');

  // Hỏi lại khi tải được dữ liệu: lúc API tắt thì chưa biết đích.
  useEffect(() => {
    let active = true;
    void fetchTarget().then((value) => active && setTarget(value));
    return () => {
      active = false;
    };
  }, [ready]);

  return target ? (
    <>
      <span>DB: {target}</span>
      {' · '}
    </>
  ) : null;
}
