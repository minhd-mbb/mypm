/** Bản nháp của view Excel: sửa đổi chờ bấm Save hoặc hết giờ tự lưu. Giữ ngoài view để còn khi rời view. */
import { useMemo } from 'react';
import { create } from 'zustand';
import { floatMessage } from '../../../shared/lib/floatMessage';
import { useNotice } from '../../../shared/lib/notice';
import { applyRules } from '../domain/dependency';
import { diffItems } from '../sync/diff';
import { addEdit, applyEdits, type Edit } from '../domain/edits';
import { useData } from './data';
import { registerUnsaved } from './lifecycle';

interface SheetDraft {
  edits: Edit[];
  /** Lúc có thay đổi đầu tiên chưa lưu, để tính giờ tự lưu. */
  since: number | null;
  push: (edits: readonly Edit[]) => void;
  clear: () => void;
  save: () => void;
}

const changesData = (edits: readonly Edit[]) => {
  const { items } = useData.getState();
  return edits.length > 0 && diffItems(items, applyEdits(items, edits)).length > 0;
};

export const useSheetDraft = create<SheetDraft>()((set, get) => ({
  edits: [],
  since: null,
  push: (added) => {
    const edits = added.reduce(addEdit, get().edits);
    // Sửa rồi trả về như cũ thì không còn gì để lưu.
    set(changesData(edits) ? { edits, since: get().since ?? Date.now() } : { edits: [], since: null });
  },
  clear: () => set({ edits: [], since: null }),
  save: () => {
    const { edits } = get();
    if (!changesData(edits)) return get().clear();
    const { items } = useData.getState();
    const outcome = applyRules(items, applyEdits(items, edits));
    // Bị luật Dependency chặn: giữ bản nháp để sửa ô sai, không mất các ô khác.
    if ('problem' in outcome) {
      floatMessage.show({ content: outcome.problem, highlight: 'error', timeout: 5 });
      return;
    }
    get().clear();
    void useData
      .getState()
      .applyEdits(edits)
      .then((saved) => saved && useNotice.getState().show('Đã lưu bảng Excel'));
  },
}));

registerUnsaved(
  () => changesData(useSheetDraft.getState().edits),
  () => useSheetDraft.getState().clear(),
);

/** Dữ liệu kèm bản nháp và số ô đang sửa. */
export function useDraftItems() {
  const items = useData((s) => s.items);
  const edits = useSheetDraft((s) => s.edits);
  return useMemo(() => {
    const draft = applyEdits(items, edits);
    const cells = new Set(edits.map((e) => `${e.id}:${e.field}`)).size;
    return { items: draft, unsaved: diffItems(items, draft).length > 0 ? cells : 0 };
  }, [items, edits]);
}
