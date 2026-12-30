/**
 * Note của Notes. Màn hình đổi ngay; mỗi note có một bộ tự lưu riêng, nên đổi sang note khác không làm mất phần chưa
 * gửi được. Giao diện chỉ đọc ghi qua store này.
 */
import { create } from 'zustand';
import { registerLogoutGuard } from '../../../shared/auth/logout';
import { Forbidden, useSession } from '../../../shared/auth/session';
import { createAutosave, type SaveState } from '../../../shared/lib/autosave';
import { floatMessage } from '../../../shared/lib/floatMessage';
import { newId } from '../../../shared/lib/id';
import { cleanDoc, parseDoc, type RichDoc } from '../domain/content';
import { isTitle, type NoteDoc, type NoteSummary } from '../domain/types';
import { Conflict, createNote, deleteNote, fetchNote, fetchNotes, moveNote, NotFound, saveNote, TooLarge } from '../sync/api';

export const NOTE_IDLE_MS = 15000;
export const NOTE_MAX_MS = 60000;

/** Khóa danh sách của một folder; `root` là gốc Notes. */
export const folderKey = (folderId: string | null): string => folderId ?? 'root';

type ListState = 'loading' | 'ready' | 'error';

interface NotesState {
  lists: Record<string, NoteSummary[]>;
  listState: Record<string, ListState>;
  docs: Record<string, NoteDoc>;
  /** Tăng mỗi lần một note được thay bằng bản trên server; trình soạn dùng để dựng lại. */
  loaded: Record<string, number>;
  loadList: (folderId: string | null) => Promise<void>;
  /** Tải một note; bản còn thay đổi chưa lưu thì không tải đè. */
  open: (id: string) => Promise<'ready' | 'missing' | 'error'>;
  create: (folderId: string | null) => Promise<string | null>;
  edit: (id: string, patch: { title?: string; content?: RichDoc }) => void;
  /** Gửi ngay. `false`: chưa lưu được. */
  save: (id: string) => Promise<boolean>;
  rename: (id: string, title: string) => Promise<void>;
  move: (id: string, folderId: string | null) => Promise<boolean>;
  remove: (id: string) => Promise<boolean>;
  /** Bỏ mọi thứ thuộc các folder đã xóa, kể cả thay đổi chưa gửi. */
  forget: (folderIds: string[]) => void;
  /** Bỏ bản đang sửa, lấy bản trên server. */
  reload: (id: string) => Promise<void>;
  /** `false`: còn note chưa lưu được. */
  flushAll: (keepalive?: boolean) => Promise<boolean>;
}

type Saver = ReturnType<typeof createAutosave>;
const savers = new Map<string, Saver>();
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((listener) => listener());
/** Tăng khi đổi người dùng: kết quả tải dở của người trước bị bỏ. */
let generation = 0;

const report = (content: string) => floatMessage.show({ content, highlight: 'error', timeout: 5 });
/** Lời từ chối theo quy tắc thì hiện đúng lời của server. */
const failed = (error: unknown, fallback: string) =>
  report(error instanceof Conflict || error instanceof Forbidden ? error.message : fallback);

/** Trạng thái gộp của mọi note, theo mức cần chú ý. */
export function notesStatus(): { state: SaveState; dueAt: number | null } {
  const all = [...savers.values()].map((saver) => saver.status());
  const state = (['conflict', 'error', 'saving', 'pending'] as const).find((s) => all.some((a) => a.state === s)) ?? 'saved';
  const due = all.flatMap((a) => (a.dueAt === null ? [] : [a.dueAt]));
  return { state, dueAt: due.length ? Math.min(...due) : null };
}
export function subscribeNotes(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
export const saveStateOf = (id: string): SaveState => savers.get(id)?.status().state ?? 'saved';

const dirty = (id: string) => saveStateOf(id) !== 'saved';
const hasUnsaved = () => notesStatus().state !== 'saved';

const drop = (id: string) => {
  savers.get(id)?.stop();
  savers.delete(id);
};

export function resetNotes(): void {
  generation++;
  [...savers.keys()].forEach(drop);
  useNotes.setState({ lists: {}, listState: {}, docs: {}, loaded: {} });
  notify();
}

type Lists = NotesState['lists'];
const mapLists = (lists: Lists, change: (list: NoteSummary[]) => NoteSummary[]): Lists =>
  Object.fromEntries(Object.entries(lists).map(([key, list]) => [key, change(list)]));
const without = <T>(record: Record<string, T>, keys: string[]): Record<string, T> =>
  Object.fromEntries(Object.entries(record).filter(([key]) => !keys.includes(key)));
const patchSummary = (lists: Lists, id: string, patch: Partial<NoteSummary>) =>
  mapLists(lists, (list) => list.map((note) => (note.id === id ? { ...note, ...patch } : note)));
const dropSummary = (lists: Lists, id: string) => mapLists(lists, (list) => list.filter((note) => note.id !== id));

export const useNotes = create<NotesState>()((set, get) => {
  const saverOf = (id: string): Saver => {
    let saver = savers.get(id);
    if (saver) return saver;
    saver = createAutosave({
      idleMs: NOTE_IDLE_MS,
      maxMs: NOTE_MAX_MS,
      isConflict: (error) => error instanceof Conflict || error instanceof NotFound,
      save: async (keepalive) => {
        const current = get().docs[id];
        const doc = { ...current, content: cleanDoc(current.content) };
        // API sẽ từ chối: nói rõ lý do, không chỉ hiện "chưa lưu được".
        if (!parseDoc(doc.content)) {
          report('Nội dung có phần không lưu được, ví dụ danh sách hay trích dẫn lồng quá sâu. Bớt cấp lồng rồi thử lại.');
          throw new Error('Nội dung ngoài danh sách cho phép.');
        }
        const version = await saveNote(id, doc, keepalive).catch((error: unknown) => {
          if (error instanceof TooLarge || error instanceof Forbidden) report(error.message);
          throw error;
        });
        // Chỉ nhận version: trong lúc gửi người dùng có thể đã sửa tiếp.
        set((s) => ({
          docs: s.docs[id] ? { ...s.docs, [id]: { ...s.docs[id], version } } : s.docs,
          lists: patchSummary(s.lists, id, { updatedAt: new Date().toISOString() }),
        }));
      },
    });
    saver.subscribe(notify);
    savers.set(id, saver);
    return saver;
  };

  /** Thay bản đang giữ bằng bản của server. */
  const put = (id: string, doc: NoteDoc) =>
    set((s) => ({ docs: { ...s.docs, [id]: doc }, loaded: { ...s.loaded, [id]: (s.loaded[id] ?? 0) + 1 } }));
  const erase = (id: string) =>
    set((s) => ({ docs: without(s.docs, [id]), loaded: without(s.loaded, [id]), lists: dropSummary(s.lists, id) }));

  return {
    lists: {},
    listState: {},
    docs: {},
    loaded: {},
    loadList: async (folderId) => {
      const key = folderKey(folderId);
      const started = generation;
      set((s) => (s.listState[key] === 'ready' ? s : { listState: { ...s.listState, [key]: 'loading' } }));
      try {
        const list = await fetchNotes(folderId);
        if (started !== generation) return;
        // Tiêu đề đang sửa chưa lưu mới hơn tiêu đề trên server.
        const fresh = list.map((note) => (dirty(note.id) && get().docs[note.id] ? { ...note, title: get().docs[note.id].title } : note));
        set((s) => ({ lists: { ...s.lists, [key]: fresh }, listState: { ...s.listState, [key]: 'ready' } }));
      } catch (error) {
        console.warn('Không tải được danh sách note.', error);
        if (started === generation && get().listState[key] !== 'ready') {
          set((s) => ({ listState: { ...s.listState, [key]: 'error' } }));
        }
      }
    },
    open: async (id) => {
      if (dirty(id)) return 'ready';
      const started = generation;
      try {
        const doc = await fetchNote(id);
        // Sửa trong lúc tải thì giữ bản đang sửa.
        if (started !== generation || dirty(id)) return 'ready';
        const current = get().docs[id];
        // Cùng version là cùng nội dung: không bắt trình soạn dựng lại (mất vị trí con trỏ).
        if (current && current.version >= doc.version) {
          set((s) => ({ docs: { ...s.docs, [id]: { ...current, folderId: doc.folderId } } }));
        } else put(id, doc);
        return 'ready';
      } catch (error) {
        if (error instanceof NotFound) return 'missing';
        console.warn('Không tải được note.', error);
        return get().docs[id] ? 'ready' : 'error';
      }
    },
    create: async (folderId) => {
      const id = newId();
      const started = generation;
      try {
        const doc = await createNote(id, folderId);
        if (started !== generation) return null;
        put(id, doc);
        const key = folderKey(folderId);
        const summary = { id, title: doc.title, updatedAt: new Date().toISOString() };
        set((s) => (s.lists[key] ? { lists: { ...s.lists, [key]: [summary, ...s.lists[key]] } } : s));
        return id;
      } catch (error) {
        failed(error, 'Không tạo được note. Kiểm tra kết nối rồi thử lại.');
        return null;
      }
    },
    edit: (id, patch) => {
      const before = get().docs[id];
      if (!before || (patch.title !== undefined && !isTitle(patch.title))) return;
      set((s) => ({
        docs: { ...s.docs, [id]: { ...before, ...patch } },
        lists: patch.title === undefined ? s.lists : patchSummary(s.lists, id, { title: patch.title }),
      }));
      saverOf(id).touch();
    },
    save: async (id) => (await savers.get(id)?.flush()) ?? true,
    rename: async (id, title) => {
      if (!isTitle(title)) return;
      // Lấy bản mới nhất trước, để không đè hoặc xung đột với thay đổi ở nơi khác.
      if ((await get().open(id)) !== 'ready' || get().docs[id]?.title === title) return;
      get().edit(id, { title });
      // Bị từ chối thì lượt lưu đã báo đúng lý do.
      if (!(await get().save(id)) && !(savers.get(id)?.cause() instanceof Forbidden)) {
        report('Chưa đổi được tên note. Kiểm tra kết nối rồi thử lại.');
      }
    },
    move: async (id, folderId) => {
      try {
        await moveNote(id, folderId);
      } catch (error) {
        console.warn('Không chuyển được note.', error);
        failed(error, 'Không chuyển được note. Kiểm tra kết nối rồi thử lại.');
        return false;
      }
      const key = folderKey(folderId);
      set((s) => {
        const moved = Object.values(s.lists)
          .flat()
          .find((note) => note.id === id);
        const lists = dropSummary(s.lists, id);
        if (moved && lists[key]) lists[key] = [moved, ...lists[key]];
        return { lists, docs: s.docs[id] ? { ...s.docs, [id]: { ...s.docs[id], folderId } } : s.docs };
      });
      return true;
    },
    remove: async (id) => {
      const waiting = dirty(id);
      // Dừng hẹn giờ để không ghi vào note đang bị xóa.
      drop(id);
      try {
        await deleteNote(id);
      } catch (error) {
        console.warn('Không xóa được note.', error);
        if (waiting) saverOf(id).touch();
        failed(error, 'Không xóa được note. Kiểm tra kết nối rồi thử lại.');
        notify();
        return false;
      }
      erase(id);
      notify();
      return true;
    },
    forget: (folderIds) => {
      const gone = Object.entries(get().docs)
        .filter(([, doc]) => doc.folderId !== null && folderIds.includes(doc.folderId))
        .map(([id]) => id);
      gone.forEach(drop);
      set((s) => ({
        docs: without(s.docs, gone),
        loaded: without(s.loaded, gone),
        lists: without(s.lists, folderIds),
        listState: without(s.listState, folderIds),
      }));
      notify();
    },
    reload: async (id) => {
      const started = generation;
      let doc: NoteDoc;
      try {
        doc = await fetchNote(id);
      } catch (error) {
        if (started !== generation) return;
        if (error instanceof NotFound) {
          drop(id);
          erase(id);
          notify();
        } else {
          // Chưa lấy được bản trên server thì chưa bỏ gì: vẫn là xung đột.
          console.warn('Không tải lại được note.', error);
          report('Không tải lại được note. Kiểm tra kết nối rồi thử lại.');
        }
        return;
      }
      if (started !== generation) return;
      drop(id);
      put(id, doc);
      set((s) => ({ lists: patchSummary(s.lists, id, { title: doc.title }) }));
      notify();
    },
    flushAll: async (keepalive = false) =>
      (await Promise.all([...savers.values()].map((saver) => saver.flush(keepalive)))).every(Boolean),
  };
});

/** Người đăng nhập gần nhất trên trang này. */
let owner = useSession.getState().user?.id;
useSession.subscribe((session, previous) => {
  if (session.status !== 'in') return;
  const id = session.user?.id;
  const other = id !== undefined && owner !== undefined && owner !== id;
  owner = id ?? owner;
  if (previous.status === 'in') return;
  // Người khác đăng nhập: note và thay đổi chưa gửi là của người trước.
  if (other) resetNotes();
  else void useNotes.getState().flushAll();
});

/** Bị từ chối thì không bao giờ gửi được: không chặn đăng xuất, để hộp hỏi bỏ nội dung quyết định. */
const flushForLogout = async () =>
  (await Promise.all([...savers.values()].map(async (s) => (await s.flush()) || s.cause() instanceof Forbidden))).every(Boolean);

registerLogoutGuard({ flush: flushForLogout, hasUnsaved, discard: resetNotes });

if (typeof window !== 'undefined') {
  const flush = (keepalive: boolean) => void useNotes.getState().flushAll(keepalive);
  window.addEventListener('beforeunload', (event) => {
    if (!hasUnsaved()) return;
    flush(true);
    event.preventDefault();
    event.returnValue = '';
  });
  document.addEventListener('visibilitychange', () => document.visibilityState === 'hidden' && flush(true));
  window.addEventListener('pagehide', () => flush(true));
  window.addEventListener('online', () => flush(false));
}
