/**
 * Bản vẽ Free mindmap. Màn hình đổi ngay; mỗi bản vẽ có một bộ tự lưu riêng, nên đổi sang bản khác không làm mất
 * phần chưa gửi được. Giao diện chỉ đọc ghi qua store này.
 */
import { create } from 'zustand';
import { registerLogoutGuard } from '../../../shared/auth/logout';
import { Forbidden, useSession } from '../../../shared/auth/session';
import { createAutosave, type SaveState } from '../../../shared/lib/autosave';
import { newId } from '../../../shared/lib/id';
import { floatMessage } from '../../../shared/lib/floatMessage';
import { Conflict, createMap, deleteMap, fetchMap, fetchMaps, NotFound, saveMap, TooLarge, type MapDoc, type MapSummary } from '../sync/api';

export const MAP_IDLE_MS = 15000;
export const MAP_MAX_MS = 60000;

interface MapsState {
  list: MapSummary[];
  listState: 'loading' | 'ready' | 'error';
  docs: Record<string, MapDoc>;
  loadList: () => Promise<void>;
  /** Tải một bản vẽ; bản còn thay đổi chưa lưu thì không tải đè. */
  open: (id: string) => Promise<'ready' | 'missing' | 'error'>;
  create: (name: string) => Promise<string | null>;
  remove: (id: string) => Promise<boolean>;
  edit: (id: string, change: (doc: MapDoc) => MapDoc) => void;
  /** Bỏ bản đang sửa, lấy bản trên server. */
  reload: (id: string) => Promise<void>;
  /** `false`: còn bản chưa lưu được. */
  flushAll: (keepalive?: boolean) => Promise<boolean>;
}

type Saver = ReturnType<typeof createAutosave>;
const savers = new Map<string, Saver>();
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((listener) => listener());
/** Tăng khi đổi người dùng: kết quả tải dở của người trước bị bỏ. */
let generation = 0;

const report = (content: string) => floatMessage.show({ content, highlight: 'error', timeout: 5 });

/** Lời từ chối theo quy tắc hoặc quyền thì hiện đúng lời của server. */
const failed = (error: unknown, fallback: string) =>
  report(error instanceof Conflict || error instanceof Forbidden ? error.message : fallback);

/** Trạng thái gộp của mọi bản vẽ, theo mức cần chú ý. */
export function mapsStatus(): { state: SaveState; dueAt: number | null } {
  const all = [...savers.values()].map((saver) => saver.status());
  const state = (['conflict', 'error', 'saving', 'pending'] as const).find((s) => all.some((a) => a.state === s)) ?? 'saved';
  const due = all.flatMap((a) => (a.dueAt === null ? [] : [a.dueAt]));
  return { state, dueAt: due.length ? Math.min(...due) : null };
}
export function subscribeMaps(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
export const saveStateOf = (id: string): SaveState => savers.get(id)?.status().state ?? 'saved';

const dirty = (id: string) => saveStateOf(id) !== 'saved';
const hasUnsaved = () => mapsStatus().state !== 'saved';

const drop = (id: string) => {
  savers.get(id)?.stop();
  savers.delete(id);
};

export function resetMaps(): void {
  generation++;
  [...savers.keys()].forEach(drop);
  useMaps.setState({ list: [], listState: 'loading', docs: {} });
  notify();
}

export const useMaps = create<MapsState>()((set, get) => {
  const saverOf = (id: string): Saver => {
    let saver = savers.get(id);
    if (saver) return saver;
    saver = createAutosave({
      idleMs: MAP_IDLE_MS,
      maxMs: MAP_MAX_MS,
      isConflict: (error) => error instanceof Conflict || error instanceof NotFound,
      save: async (keepalive) => {
        const doc = get().docs[id];
        const version = await saveMap(id, doc, keepalive).catch((error: unknown) => {
          if (error instanceof TooLarge || error instanceof Forbidden) report(error.message);
          throw error;
        });
        // Chỉ nhận version: trong lúc gửi người dùng có thể đã sửa tiếp.
        set((s) => (s.docs[id] ? { docs: { ...s.docs, [id]: { ...s.docs[id], version } } } : s));
      },
    });
    saver.subscribe(notify);
    savers.set(id, saver);
    return saver;
  };
  const put = (id: string, doc: MapDoc) => set((s) => ({ docs: { ...s.docs, [id]: doc } }));

  return {
    list: [],
    listState: 'loading',
    docs: {},
    loadList: async () => {
      const started = generation;
      try {
        const list = await fetchMaps();
        if (started !== generation) return;
        // Tên đang sửa chưa lưu mới hơn tên trên server.
        set({ list: list.map((m) => (dirty(m.id) ? { ...m, name: get().docs[m.id].name } : m)), listState: 'ready' });
      } catch (error) {
        console.warn('Không tải được danh sách bản vẽ.', error);
        if (started === generation && get().listState !== 'ready') set({ listState: 'error' });
      }
    },
    open: async (id) => {
      if (dirty(id)) return 'ready';
      const started = generation;
      try {
        const doc = await fetchMap(id);
        // Sửa trong lúc tải thì giữ bản đang sửa.
        if (started === generation && !dirty(id)) put(id, doc);
        return 'ready';
      } catch (error) {
        if (error instanceof NotFound) return 'missing';
        console.warn('Không tải được bản vẽ.', error);
        return get().docs[id] ? 'ready' : 'error';
      }
    },
    create: async (name) => {
      const id = newId();
      try {
        const doc = await createMap(id, name);
        put(id, doc);
        set((s) => ({ list: [{ id, name: doc.name, updatedAt: new Date().toISOString() }, ...s.list] }));
        return id;
      } catch (error) {
        failed(error, 'Không tạo được bản vẽ. Kiểm tra kết nối rồi thử lại.');
        return null;
      }
    },
    remove: async (id) => {
      const waiting = dirty(id);
      // Dừng hẹn giờ để không ghi vào bản đang bị xóa.
      drop(id);
      try {
        await deleteMap(id);
      } catch (error) {
        console.warn('Không xóa được bản vẽ.', error);
        if (waiting) saverOf(id).touch();
        failed(error, 'Không xóa được bản vẽ. Kiểm tra kết nối rồi thử lại.');
        notify();
        return false;
      }
      set((s) => {
        const { [id]: _gone, ...docs } = s.docs;
        return { docs, list: s.list.filter((m) => m.id !== id) };
      });
      notify();
      return true;
    },
    edit: (id, change) => {
      const before = get().docs[id];
      if (!before) return;
      const after = change(before);
      if (after === before) return;
      put(id, after);
      if (after.name !== before.name) {
        set((s) => ({ list: s.list.map((m) => (m.id === id ? { ...m, name: after.name } : m)) }));
      }
      saverOf(id).touch();
    },
    reload: async (id) => {
      const started = generation;
      let doc: MapDoc;
      try {
        doc = await fetchMap(id);
      } catch (error) {
        if (started !== generation) return;
        if (error instanceof NotFound) {
          drop(id);
          set((s) => {
            const { [id]: _gone, ...docs } = s.docs;
            return { docs, list: s.list.filter((m) => m.id !== id) };
          });
          notify();
        } else {
          // Chưa lấy được bản trên server thì chưa bỏ gì: vẫn là xung đột.
          console.warn('Không tải lại được bản vẽ.', error);
          report('Không tải lại được bản vẽ. Kiểm tra kết nối rồi thử lại.');
        }
        return;
      }
      if (started !== generation) return;
      drop(id);
      put(id, doc);
      notify();
      await get().loadList();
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
  // Người khác đăng nhập: bản vẽ và thay đổi chưa gửi là của người trước.
  if (other) resetMaps();
  else void useMaps.getState().flushAll();
});

/** Bị từ chối thì không bao giờ gửi được: không chặn đăng xuất, để hộp hỏi bỏ nội dung quyết định. */
const flushForLogout = async () =>
  (await Promise.all([...savers.values()].map(async (s) => (await s.flush()) || s.cause() instanceof Forbidden))).every(Boolean);

registerLogoutGuard({ flush: flushForLogout, hasUnsaved, discard: resetMaps });

if (typeof window !== 'undefined') {
  const flush = (keepalive: boolean) => void useMaps.getState().flushAll(keepalive);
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
