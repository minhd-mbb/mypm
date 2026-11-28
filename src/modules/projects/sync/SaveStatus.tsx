import { useEffect, useState } from 'react';
import { queue, useData } from '../store/data';
import { fetchTarget } from './api';

const TICK_MS = 1000;

/** Trạng thái lưu và database đang dùng, đặt ở thanh trạng thái cạnh số phiên bản. */
export function SaveStatus() {
  const [status, setStatus] = useState(() => queue.status());
  const [now, setNow] = useState(() => Date.now());
  const [target, setTarget] = useState<string | null>(null);
  const ready = useData((s) => s.loadState === 'ready');

  useEffect(() => {
    const read = () => {
      setStatus(queue.status());
      setNow(Date.now());
    };
    read();
    return queue.subscribe(read);
  }, []);

  useEffect(() => {
    if (status.state !== 'pending') return;
    const timer = window.setInterval(() => setNow(Date.now()), TICK_MS);
    return () => window.clearInterval(timer);
  }, [status.state]);

  // Hỏi lại khi tải được dữ liệu: lúc API tắt thì chưa biết đích.
  useEffect(() => {
    let active = true;
    void fetchTarget().then((value) => active && setTarget(value));
    return () => {
      active = false;
    };
  }, [ready]);

  const seconds = Math.max(0, Math.ceil(((status.dueAt ?? now) - now) / TICK_MS));
  return (
    <span className="flex min-w-0 items-center gap-2">
      {/* Không đặt cả dòng làm vùng thông báo: số giây đếm ngược sẽ bị đọc liên tục. */}
      {!ready ? null : status.state === 'error' ? (
        <span role="alert" className="truncate font-semibold text-danger">
          Chưa lưu được
        </span>
      ) : (
        <span className="truncate">
          {status.state === 'saving' && 'Đang lưu…'}
          {status.state === 'saved' && 'Đã lưu'}
          {status.state === 'pending' && `${status.count} thay đổi chờ lưu (còn ${seconds} giây)`}
        </span>
      )}
      {target && <span className="shrink-0">DB: {target}</span>}
    </span>
  );
}
