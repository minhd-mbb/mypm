/** `/notes`: ba cột gồm cây folder, nội dung folder đang chọn, trình soạn. */
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { floatMessage } from '../../shared/lib/floatMessage';
import { ModuleFrame } from '../../shared/layout/ModuleFrame';
import { Button } from '../../shared/ui/Button';
import { EmptyState } from '../../shared/ui/EmptyState';
import { ResizeHandle } from '../../shared/ui/ResizeHandle';
import { DeleteDialog } from './components/DeleteDialog';
import { FolderTree } from './components/FolderTree';
import { MoveDialog } from './components/MoveDialog';
import type { Target } from './components/moving';
import { NoteList } from './components/NoteList';
import { subtreeOf } from './domain/folders';
import { useFolders } from './store/folders';
import { useNotes } from './store/notes';
import { LIST_WIDTH, useListWidth } from './store/view';
import { useNotesRoute } from './url';
import { NoteEditor } from './views/NoteEditor';

const report = (content: string) => floatMessage.show({ content, highlight: 'warning', timeout: 5 });

export default function NotesModule() {
  const route = useNotesRoute();
  const { folderId, noteId, invalid, go } = route;
  const latest = useRef(route);
  latest.current = route;
  const folders = useFolders((s) => s.folders);
  const foldersState = useFolders((s) => s.state);
  const load = useFolders((s) => s.load);
  const loadList = useNotes((s) => s.loadList);
  const open = useNotes((s) => s.open);
  const width = useListWidth((s) => s.width);
  const setWidth = useListWidth((s) => s.setWidth);
  /** Cây đã tải lại kể từ khi mở module: mới kết luận được folder trong địa chỉ có tồn tại hay không. */
  const [fresh, setFresh] = useState(false);
  const [moving, setMoving] = useState<Target | null>(null);
  const [removing, setRemoving] = useState<Target | null>(null);
  /** Note tải không được; `attempt` tăng khi bấm thử lại. */
  const [failed, setFailed] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => void load().then(() => setFresh(true)), [load]);
  useEffect(() => void loadList(folderId), [folderId, loadList]);

  const lostFolder =
    invalid.folder || (fresh && foldersState === 'ready' && folderId !== null && !folders.some((f) => f.id === folderId));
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

  const createNote = () =>
    void useNotes
      .getState()
      .create(folderId)
      .then((id) => {
        if (!id) return;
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
          if (moved) void load();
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
    const noteFolder = noteId ? useNotes.getState().docs[noteId]?.folderId : null;
    const leavesFolder = folderId !== null && gone.includes(folderId);
    const closesNote = target.kind === 'note' ? noteId === target.id : !!noteFolder && gone.includes(noteFolder);
    if (leavesFolder || closesNote) go(leavesFolder ? target.from : folderId, closesNote ? null : noteId, true);
    const done =
      target.kind === 'folder' ? await useFolders.getState().remove(target.id) : await useNotes.getState().remove(target.id);
    if (!done) {
      if (leavesFolder || closesNote) latest.current.go(folderId, noteId, true);
    } else if (target.kind === 'note') void load();
  };

  return (
    <ModuleFrame
      title="Notes"
      sidebarResizable
      sidebar={(onNavigate) => (
        <FolderTree
          selected={folderId}
          onOpen={(id) => {
            go(id);
            onNavigate();
          }}
          onMove={move}
        />
      )}
      heading={<span className="truncate font-semibold">Notes</span>}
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
      ) : (
        <div className="flex h-full min-h-0">
          {/* Dưới 768px hiện một cột: danh sách, hoặc trình soạn khi đã chọn note. */}
          <section
            aria-label="Danh sách"
            className={`flex min-h-0 w-full shrink-0 flex-col bg-surface md:w-(--notes-list-width) ${noteId ? 'max-md:hidden' : ''}`}
            style={{ '--notes-list-width': `${width}px` } as CSSProperties}
          >
            <NoteList
              folderId={folderId}
              noteId={noteId}
              onOpenFolder={(id) => go(id)}
              onOpenNote={(id) => go(folderId, id)}
              onCreateNote={createNote}
              onMove={move}
              onMoveRequest={setMoving}
              onRemoveRequest={askRemove}
            />
          </section>
          <ResizeHandle
            label="Độ rộng cột danh sách"
            value={width}
            min={LIST_WIDTH.min}
            max={LIST_WIDTH.max}
            step={16}
            resetValue={LIST_WIDTH.initial}
            onChange={setWidth}
            className="hidden shrink-0 border-l border-line md:block"
          />
          <section aria-label="Trình soạn" className={`min-h-0 min-w-0 flex-1 ${noteId ? '' : 'max-md:hidden'}`}>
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
        </div>
      )}
      {moving && <MoveDialog target={moving} onClose={() => setMoving(null)} onMove={(to) => move(moving, to)} />}
      {removing && <DeleteDialog target={removing} onClose={() => setRemoving(null)} onConfirm={() => void remove(removing)} />}
    </ModuleFrame>
  );
}
