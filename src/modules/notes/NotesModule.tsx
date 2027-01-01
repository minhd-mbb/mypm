/** `/notes`: thanh bên là một cây folder kèm note, vùng còn lại là trình soạn. */
import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { floatMessage } from '../../shared/lib/floatMessage';
import { ModuleFrame } from '../../shared/layout/ModuleFrame';
import type { SidebarSize } from '../../shared/layout/sidebarWidth';
import { Button } from '../../shared/ui/Button';
import { EmptyState } from '../../shared/ui/EmptyState';
import { Breadcrumb } from './components/Breadcrumb';
import { DeleteDialog } from './components/DeleteDialog';
import { MoveDialog } from './components/MoveDialog';
import type { Target } from './components/moving';
import { NoteTree } from './components/NoteTree';
import { childrenOf, pathTo, subtreeOf } from './domain/folders';
import { useFolders } from './store/folders';
import { folderKey, useNotes } from './store/notes';
import { LIST_WIDTH, useListWidth, useNotesView } from './store/view';
import { useNotesRoute } from './url';
import { NoteEditor } from './views/NoteEditor';

const report = (content: string) => floatMessage.show({ content, highlight: 'warning', timeout: 5 });

/** Thanh bên của Notes rộng hơn các module khác; khóa lưu giữ từ khi còn là cột danh sách. */
const SIDEBAR: SidebarSize = { useWidth: useListWidth, ...LIST_WIDTH, step: 16 };

/** Dưới ngưỡng `lg`, `ModuleFrame` ẩn thanh bên: cây phải nằm trong vùng nội dung. */
const NARROW = '(max-width: 63.99rem)';
const useNarrow = () =>
  useSyncExternalStore(
    (notify) => {
      const media = window.matchMedia?.(NARROW);
      media?.addEventListener('change', notify);
      return () => media?.removeEventListener('change', notify);
    },
    () => window.matchMedia?.(NARROW).matches ?? false,
  );

const revealPath = (folderId: string | null) =>
  useNotesView.getState().reveal(pathTo(useFolders.getState().folders, folderId).map((f) => f.id));

export default function NotesModule() {
  const route = useNotesRoute();
  const { folderId, noteId, invalid, go } = route;
  const latest = useRef(route);
  latest.current = route;
  const folders = useFolders((s) => s.folders);
  const foldersState = useFolders((s) => s.state);
  const load = useFolders((s) => s.load);
  const loadList = useNotes((s) => s.loadList);
  const listState = useNotes((s) => s.listState);
  const open = useNotes((s) => s.open);
  /** Folder chứa note đang mở; `undefined` khi chưa biết. */
  const noteFolder = useNotes((s) => (noteId ? s.docs[noteId]?.folderId : undefined));
  const opened = useNotesView((s) => s.opened);
  const narrow = useNarrow();
  /** Cây đã tải lại kể từ khi mở module: mới kết luận được folder trong địa chỉ có tồn tại hay không. */
  const [fresh, setFresh] = useState(false);
  const [moving, setMoving] = useState<Target | null>(null);
  const [removing, setRemoving] = useState<Target | null>(null);
  /** Note tải không được; `attempt` tăng khi bấm thử lại. */
  const [failed, setFailed] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  /** Folder đã đọc danh sách kể từ khi mở module. */
  const requested = useRef(new Set<string>());

  useEffect(() => void load().then(() => setFresh(true)), [load]);

  // Chỉ đọc danh sách của gốc và các folder đang mở, mỗi folder một lần.
  useEffect(() => {
    const openUnder = (parentId: string | null): string[] =>
      childrenOf(folders, parentId).flatMap((f) => (opened[f.id] ? [f.id, ...openUnder(f.id)] : []));
    for (const id of [null, ...openUnder(null)]) {
      const key = folderKey(id);
      // Không còn trạng thái nghĩa là store vừa được xóa (đổi người dùng): đọc lại.
      if (requested.current.has(key) && useNotes.getState().listState[key] !== undefined) continue;
      requested.current.add(key);
      void loadList(id);
    }
  }, [folders, opened, listState, loadList]);

  // Mở tới folder trong địa chỉ và folder chứa note đang mở. Người dùng đóng lại thì giữ đóng.
  const knowsFolder = folders.some((f) => f.id === folderId);
  useEffect(() => {
    if (knowsFolder) revealPath(folderId);
  }, [folderId, knowsFolder]);
  const knowsNoteFolder = folders.some((f) => f.id === noteFolder);
  useEffect(() => {
    if (knowsNoteFolder) revealPath(noteFolder!);
  }, [noteId, noteFolder, knowsNoteFolder]);

  const lostFolder =
    invalid.folder || (fresh && foldersState === 'ready' && folderId !== null && !knowsFolder);
  useEffect(() => {
    if (!lostFolder) return;
    report('Không tìm thấy folder.');
    latest.current.go(null, latest.current.noteId, true);
  }, [lostFolder]);

  useEffect(() => {
    if (!invalid.note) return;
    report('Không tìm thấy note.');
    latest.current.go(latest.current.folderId, null, true);
  }, [invalid.note]);

  const noteGone = () => {
    report('Không tìm thấy note.');
    latest.current.go(latest.current.folderId, null, true);
  };
  useEffect(() => {
    if (!noteId) return;
    setFailed(null);
    void open(noteId).then((result) => {
      if (latest.current.noteId !== noteId) return;
      if (result === 'missing') noteGone();
      else if (result === 'error') setFailed(noteId);
    });
  }, [noteId, open, attempt]);

  const openFolder = (id: string | null) => {
    revealPath(id);
    // Bấm lại một folder đã đọc thì đọc mới, phòng note đổi ở thiết bị khác.
    if (requested.current.has(folderKey(id))) void loadList(id);
    go(id);
  };

  const createNote = () =>
    void useNotes
      .getState()
      .create(folderId)
      .then((id) => {
        if (!id) return;
        revealPath(folderId);
        latest.current.go(folderId, id);
        void load();
      });

  const move = (target: Target, to: string | null) => {
    if (target.kind === 'folder') void useFolders.getState().move(target.id, to);
    else
      void useNotes
        .getState()
        .move(target.id, to)
        .then((moved) => {
          if (!moved) return;
          // Note đang mở: địa chỉ theo nó sang folder mới.
          if (latest.current.noteId === target.id) latest.current.go(to, target.id, true);
          void load();
        });
  };

  const askRemove = (target: Target) => {
    // Số note trong hộp xác nhận phải là số mới nhất.
    void load();
    setRemoving(target);
  };

  /** Rời chỗ sắp bị xóa trước khi xóa; xóa không được thì quay lại. */
  const remove = async (target: Target) => {
    const gone = target.kind === 'folder' ? subtreeOf(folders, target.id) : [];
    const heldBy = noteId ? useNotes.getState().docs[noteId]?.folderId : null;
    const leavesFolder = folderId !== null && gone.includes(folderId);
    const closesNote = target.kind === 'note' ? noteId === target.id : !!heldBy && gone.includes(heldBy);
    if (leavesFolder || closesNote) go(leavesFolder ? target.from : folderId, closesNote ? null : noteId, true);
    const done =
      target.kind === 'folder' ? await useFolders.getState().remove(target.id) : await useNotes.getState().remove(target.id);
    if (!done) {
      if (leavesFolder || closesNote) latest.current.go(folderId, noteId, true);
    } else if (target.kind === 'note') void load();
  };

  const tree = (onNavigate: () => void) => (
    <NoteTree
      folderId={folderId}
      noteId={noteId}
      onOpenFolder={(id) => {
        openFolder(id);
        onNavigate();
      }}
      onOpenNote={(from, id) => {
        go(from, id);
        onNavigate();
      }}
      onCreateNote={() => {
        createNote();
        onNavigate();
      }}
      onMove={move}
      onMoveRequest={setMoving}
      onRemoveRequest={askRemove}
    />
  );

  return (
    <ModuleFrame
      title="Notes"
      sidebarResizable
      sidebarSize={SIDEBAR}
      sidebar={tree}
      heading={
        <>
          <h1 className="sr-only">Notes</h1>
          <Breadcrumb folders={folders} folderId={noteFolder === undefined ? folderId : noteFolder} onOpen={openFolder} />
        </>
      }
    >
      {foldersState === 'loading' ? (
        <EmptyState tone="loading" title="Đang tải…" />
      ) : foldersState === 'error' ? (
        <EmptyState
          tone="error"
          title="Không tải được"
          description="Kiểm tra kết nối rồi thử lại."
          action={<Button onClick={() => void load()}>Thử lại</Button>}
        />
      ) : narrow && !noteId ? (
        <div className="h-full overflow-y-auto bg-surface">{tree(() => {})}</div>
      ) : (
        <section aria-label="Trình soạn" className="h-full min-h-0 min-w-0">
          {noteId && failed === noteId ? (
            <EmptyState
              tone="error"
              title="Không tải được note"
              description="Kiểm tra kết nối rồi thử lại."
              action={<Button onClick={() => setAttempt((n) => n + 1)}>Thử lại</Button>}
            />
          ) : noteId ? (
            <NoteEditor key={noteId} id={noteId} onBack={() => go(folderId)} onGone={noteGone} />
          ) : (
            <EmptyState
              title="Chưa chọn note"
              action={
                <Button variant="primary" onClick={createNote}>
                  Note mới
                </Button>
              }
            />
          )}
        </section>
      )}
      {moving && <MoveDialog target={moving} onClose={() => setMoving(null)} onMove={(to) => move(moving, to)} />}
      {removing && <DeleteDialog target={removing} onClose={() => setRemoving(null)} onConfirm={() => void remove(removing)} />}
    </ModuleFrame>
  );
}
