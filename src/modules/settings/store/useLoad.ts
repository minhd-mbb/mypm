import { useCallback, useEffect, useRef, useState } from 'react';
import type { Result } from './users';

export type Loaded<T> = { state: 'loading' } | { state: 'error'; error: string } | { state: 'ready'; data: T };

/** Đọc một lần khi mở màn hình; `reload` để thử lại. `load` phải ổn định (dùng `useCallback` nếu cần). */
export function useLoad<T>(load: () => Promise<Result<T>>): [Loaded<T>, () => void] {
  const [value, setValue] = useState<Loaded<T>>({ state: 'loading' });
  const latest = useRef(0);
  const reload = useCallback(() => {
    const turn = ++latest.current;
    setValue({ state: 'loading' });
    void load().then((result) => {
      if (turn !== latest.current) return;
      setValue(result.ok ? { state: 'ready', data: result.data } : { state: 'error', error: result.error });
    });
  }, [load]);
  useEffect(() => {
    reload();
    return () => void latest.current++;
  }, [reload]);
  return [value, reload];
}
