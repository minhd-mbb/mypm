import { useEffect, useState } from 'react';
import { mapsStatus, subscribeMaps } from '../store/maps';

const TICK_MS = 1000;

/** Trạng thái lưu của Free mindmap, đặt bên phải thanh trạng thái. */
export function SaveStatus() {
  const [status, setStatus] = useState(mapsStatus);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const read = () => {
      setStatus(mapsStatus());
      setNow(Date.now());
    };
    read();
    return subscribeMaps(read);
  }, []);

  useEffect(() => {
    if (status.state !== 'pending') return;
    const timer = window.setInterval(() => setNow(Date.now()), TICK_MS);
    return () => window.clearInterval(timer);
  }, [status.state]);

  if (status.state === 'error' || status.state === 'conflict') {
    return (
      <span role="alert" className="truncate font-semibold text-danger">
        Chưa lưu được
      </span>
    );
  }
  const seconds = Math.max(0, Math.ceil(((status.dueAt ?? now) - now) / TICK_MS));
  return (
    <span className="truncate">
      {status.state === 'saving' && 'Đang lưu…'}
      {status.state === 'saved' && 'Saved'}
      {status.state === 'pending' && `Thay đổi chờ lưu (còn ${seconds} giây)`}
    </span>
  );
}
