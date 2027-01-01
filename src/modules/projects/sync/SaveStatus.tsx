import { useEffect, useState } from 'react';
import { useSession } from '../../../shared/auth/session';
import { queue, useData } from '../store/data';

const TICK_MS = 1000;

/** Trạng thái lưu, đặt bên phải thanh trạng thái. */
export function SaveStatus() {
  const [status, setStatus] = useState(() => queue.status());
  const [now, setNow] = useState(() => Date.now());
  const ready = useData((s) => s.loadState === 'ready');
  // Màn đăng nhập: "Saved" không có nghĩa; thay đổi còn chờ hoặc lỗi thì vẫn hiện.
  const signedOut = useSession((s) => s.status === 'out');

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
          {status.state === 'saved' && !signedOut && 'Saved'}
          {status.state === 'paused' && `${status.count} thay đổi chờ đăng nhập`}
          {status.state === 'pending' && `${status.count} thay đổi chờ lưu (còn ${seconds} giây)`}
        </span>
      )}
    </span>
  );
}
