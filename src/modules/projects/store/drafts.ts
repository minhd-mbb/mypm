/**
 * Tên, mô tả, Assignee đang gõ mà chưa Save. Giữ ngoài bảng chi tiết để không mất khi bảng bị đóng từ ngoài
 * (nút Back); không lưu xuống trình duyệt.
 */
import { create } from 'zustand';
import type { Item, Status } from '../domain/types';
import { isFilledName } from '../domain/validate';
import { useData } from './data';
import { registerUnsaved } from './lifecycle';

export type TextField = 'name' | 'description' | 'assignee';

export interface Draft {
  name?: string;
  description?: string;
  assignee?: string;
  /** Lần Save gần nhất không thành công. */
  failed?: boolean;
}

const TEXT_FIELDS: readonly TextField[] = ['name', 'description', 'assignee'];

/** Giá trị sẽ lưu của chữ đang gõ: Assignee bỏ khoảng trắng đầu cuối. */
const toSave = (field: TextField, value: string) => (field === 'assignee' ? value.trim() : value);

/** Trường trong bản nháp khác với dữ liệu đang có. */
export function changedText(draft: Draft | undefined, item: Item | undefined): Partial<Pick<Item, TextField>> {
  const changed: Partial<Pick<Item, TextField>> = {};
  for (const field of TEXT_FIELDS) {
    const typed = draft?.[field];
    if (!item || typed === undefined) continue;
    const value = toSave(field, typed);
    if (value !== (item[field] ?? '')) changed[field] = value;
  }
  return changed;
}

/** Tên đang sửa thành trống: API sẽ từ chối nên không được gửi. */
export const hasBlankName = (changed: Partial<Pick<Item, TextField>>): boolean =>
  changed.name !== undefined && !isFilledName(changed.name);

interface DraftState {
  drafts: Record<string, Draft>;
  edit: (id: string, field: TextField, value: string) => void;
  discard: (id: string) => void;
  /** Gửi phần đã đổi. `true` khi đã lưu (hoặc không có gì để lưu); tên trống thì không gửi gì. */
  save: (id: string) => Promise<boolean>;
}

export const useDrafts = create<DraftState>()((set, get) => {
  const put = (id: string, draft: Draft | null) =>
    set((s) => {
      const drafts = { ...s.drafts };
      if (draft) drafts[id] = draft;
      else delete drafts[id];
      return { drafts };
    });

  return {
    drafts: {},
    edit: (id, field, value) => put(id, { ...get().drafts[id], [field]: value }),
    discard: (id) => put(id, null),
    save: async (id) => {
      const sent = changedText(get().drafts[id], useData.getState().items[id]);
      if (Object.keys(sent).length === 0) return true;
      if (hasBlankName(sent)) return false;
      put(id, { ...get().drafts[id], failed: false });
      const saved = await useData.getState().updateText(id, sent);
      const draft = get().drafts[id];
      if (!draft) return saved;
      if (!saved) {
        put(id, { ...draft, failed: true });
        return false;
      }
      // Chữ gõ thêm trong lúc đang lưu vẫn là bản nháp.
      const rest: Draft = {};
      for (const field of TEXT_FIELDS) {
        const typed = draft[field];
        // Trường không nằm trong lần gửi mà bản nháp trùng giá trị cũ thì cũng bỏ được.
        const stored = sent[field] ?? useData.getState().items[id]?.[field] ?? '';
        if (typed !== undefined && toSave(field, typed) !== stored) rest[field] = typed;
      }
      put(id, Object.keys(rest).length ? rest : null);
      return true;
    },
  };
});

export const clearDrafts = () => useDrafts.setState({ drafts: {} });

/** Mục mới đang nhập, theo mục cha; giữ lại khi bảng bị đóng bằng nút Back. */
export interface CreateDraft {
  code: string;
  name: string;
  description: string;
  start: string;
  end: string;
  status: Status;
  urgent: boolean;
  /** Danh sách đang gõ ở chế độ Thêm nhiều. */
  bulk: string;
}

interface CreateDraftState {
  drafts: Record<string, CreateDraft>;
  edit: (parentId: string, draft: CreateDraft) => void;
  discard: (parentId: string) => void;
}

export const useCreateDrafts = create<CreateDraftState>()((set) => ({
  drafts: {},
  edit: (parentId, draft) => set((s) => ({ drafts: { ...s.drafts, [parentId]: draft } })),
  discard: (parentId) =>
    set((s) => {
      const drafts = { ...s.drafts };
      delete drafts[parentId];
      return { drafts };
    }),
}));

registerUnsaved(
  () => Object.values(useCreateDrafts.getState().drafts).some((d) => d.name.trim() !== '' || d.bulk.trim() !== ''),
  () => useCreateDrafts.setState({ drafts: {} }),
);

registerUnsaved(() => {
  const { items } = useData.getState();
  return Object.entries(useDrafts.getState().drafts).some(
    ([id, draft]) => Object.keys(changedText(draft, items[id])).length > 0,
  );
}, clearDrafts);
