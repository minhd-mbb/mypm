import { useState } from 'react';
import { useNavigate } from 'react-router';
import { useMaps } from '../store/maps';

export const NEW_MAP_NAME = 'Bản vẽ mới';

/** Tạo bản vẽ rồi mở nó. */
export function useCreateMap(onDone?: () => void) {
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();
  const create = async () => {
    setBusy(true);
    const id = await useMaps.getState().create(NEW_MAP_NAME);
    setBusy(false);
    if (!id) return;
    void navigate(`/mindmaps/${id}`);
    onDone?.();
  };
  return { create: () => void create(), busy };
}
