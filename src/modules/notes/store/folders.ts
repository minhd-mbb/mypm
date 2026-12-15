/** Cây folder của Notes. Mỗi thao tác ghi lên server rồi tải lại cả cây (tối đa 200 folder). */
import { create } from 'zustand';
import { useSession } from '../../../shared/auth/session';
import { floatMessage } from '../../../shared/lib/floatMessage';
import { newId } from '../../../shared/lib/id';
import { subtreeOf } from '../domain/folders';
import { isFolderName, type Folder } from '../domain/types';
import { Conflict, createFolder, deleteFolder, fetchFolders, updateFolder } from '../sync/api';
import { useNotes } from './notes';

export const NEW_FOLDER_NAME = 'Folder mới';

interface FoldersState {
  folders: Folder[];
  state: 'loading' | 'ready' | 'error';
  load: () => Promise<void>;
  create: (parentId: string | null) => Promise<string | null>;
  rename: (id: string, name: string) => Promise<void>;
  move: (id: string, parentId: string | null) => Promise<boolean>;
  /** Xóa cả folder con và note bên trong. */
  remove: (id: string) => Promise<boolean>;
}

/** Tăng khi đổi người dùng: kết quả tải dở của người trước bị bỏ. */
let generation = 0;

export function resetFolders(): void {
  generation++;
  useFolders.setState({ folders: [], state: 'loading' });
}

/** `false`: server không nhận; đã báo cho người dùng. */
async function write(run: () => Promise<void>, fallback: string): Promise<boolean> {
  try {
    await run();
    return true;
  } catch (error) {
    console.warn(fallback, error);
    floatMessage.show({ content: error instanceof Conflict ? error.message : fallback, highlight: 'error', timeout: 5 });
    return false;
  }
}

export const useFolders = create<FoldersState>()((set, get) => ({
  folders: [],
  state: 'loading',
  load: async () => {
    const started = generation;
    try {
      const folders = await fetchFolders();
      if (started === generation) set({ folders, state: 'ready' });
    } catch (error) {
      console.warn('Không tải được cây folder.', error);
      if (started === generation && get().state !== 'ready') set({ state: 'error' });
    }
  },
  create: async (parentId) => {
    const id = newId();
    const done = await write(() => createFolder(id, parentId, NEW_FOLDER_NAME), 'Không tạo được folder. Kiểm tra kết nối rồi thử lại.');
    await get().load();
    return done ? id : null;
  },
  rename: async (id, value) => {
    const name = value.trim();
    if (!isFolderName(name) || get().folders.find((f) => f.id === id)?.name === name) return;
    await write(() => updateFolder(id, { name }), 'Không đổi được tên folder. Kiểm tra kết nối rồi thử lại.');
    await get().load();
  },
  move: async (id, parentId) => {
    const done = await write(() => updateFolder(id, { parentId }), 'Không chuyển được folder. Kiểm tra kết nối rồi thử lại.');
    await get().load();
    return done;
  },
  remove: async (id) => {
    const gone = subtreeOf(get().folders, id);
    const done = await write(() => deleteFolder(id), 'Không xóa được folder. Kiểm tra kết nối rồi thử lại.');
    if (done) {
      useNotes.getState().forget(gone);
      set((s) => ({ folders: s.folders.filter((f) => !gone.includes(f.id)) }));
    }
    await get().load();
    return done;
  },
}));

let owner = useSession.getState().user?.id;
useSession.subscribe((session) => {
  const id = session.status === 'in' ? session.user?.id : undefined;
  if (id === undefined) return;
  if (owner !== undefined && owner !== id) resetFolders();
  owner = id;
});
