import { useEffect } from 'react';
import { clampScope, validLock } from '../domain/lock';
import { useData } from './data';
import { useProjectsUi } from './ui';

/** Node đang khóa, chỉ trả khi còn trong dữ liệu. Tải xong mà node không còn (bị xóa, bị thu quyền) thì mở khóa. */
export function useLock(): string | null {
  const stored = useProjectsUi((s) => s.lock);
  const items = useData((s) => s.items);
  const ready = useData((s) => s.loadState === 'ready');
  const lockId = validLock(items, stored);

  useEffect(() => {
    if (ready && stored !== null && lockId === null) useProjectsUi.getState().setLock(null);
  }, [ready, stored, lockId]);

  return lockId;
}

/** Phạm vi của màn hình ngoài module Dự án, đã đưa về trong vùng khóa. `wanted` là giá trị chưa tin cậy từ URL. */
export function useLockedScope(wanted: string | null): string | null {
  const lockId = useLock();
  const items = useData((s) => s.items);
  return clampScope(items, lockId, wanted);
}
