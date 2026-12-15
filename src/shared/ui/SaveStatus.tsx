import { useEffect, useState } from 'react';
import type { SaveState } from '../lib/autosave';

const TICK_MS = 1000;

export interface SaveStatusProps {
  /** Trạng thái hiện tại; `dueAt`: lúc sẽ lưu khi đang chờ. */
  read: () => { state: SaveState; dueAt: number | null };
  /** Gọi `listener` mỗi khi trạng thái đổi; trả hàm bỏ đăng ký. */
  subscribe: (listener: () => void) => () => void;
}

/** Trạng thái tự lưu của một module, đặt bên phải thanh trạng thái. `read`, `subscribe` phải là hàm ổn định. */
export function SaveStatus({ read, subscribe }: SaveStatusProps) {
  const [status, setStatus] = useState(read);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const update = () => {
      setStatus(read());
      setNow(Date.now());
    };
    update();
    return subscribe(update);
  }, [read, subscribe]);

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
