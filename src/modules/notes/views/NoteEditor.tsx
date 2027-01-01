/** Cột soạn: tiêu đề, nút Save, toàn màn hình và trình soạn của một note. */
import { EditorContent, useEditor } from '@tiptap/react';
import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { useNotice } from '../../../shared/lib/notice';
import { Button } from '../../../shared/ui/Button';
import { EmptyState } from '../../../shared/ui/EmptyState';
import { ArrowLeft, FullscreenEnter, FullscreenExit, Save } from '../../../shared/ui/icons';
import { ToolbarButton } from '../../../shared/ui/ToolbarButton';
import { Tooltip } from '../../../shared/ui/Tooltip';
import { EditorToolbar } from '../components/EditorToolbar';
import { EXTENSIONS } from '../components/extensions';
import { LineNumbers } from '../components/LineNumbers';
import '../components/editor.css';
import type { RichDoc } from '../domain/content';
import { MAX_TITLE } from '../domain/types';
import { saveStateOf, subscribeNotes, useNotes } from '../store/notes';
import { SaveStatus } from '../sync/SaveStatus';

interface NoteEditorProps {
  id: string;
  /** Về danh sách (màn hẹp). */
  onBack: () => void;
  /** Note đang mở không còn nữa. */
  onGone: () => void;
}

const save = async (id: string) => {
  if (await useNotes.getState().save(id)) useNotice.getState().show('Đã lưu');
};

export function NoteEditor({ id, onBack, onGone }: NoteEditorProps) {
  const exists = useNotes((s) => !!s.docs[id]);
  const loaded = useNotes((s) => s.loaded[id]);
  const [full, setFull] = useState(false);

  // Rời note (đổi note, đổi folder, rời module) thì lưu ngay.
  useEffect(() => () => void useNotes.getState().save(id), [id]);

  const seen = useRef(false);
  const gone = useRef(onGone);
  gone.current = onGone;
  useEffect(() => {
    if (exists) seen.current = true;
    else if (seen.current) gone.current();
  }, [exists]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 's') {
        event.preventDefault();
        void save(id);
        // Menu, hộp thoại đã xử lý Esc thì không thoát toàn màn hình.
      } else if (event.key === 'Escape' && !event.defaultPrevented) setFull(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [id]);

  if (!exists) return <EmptyState tone="loading" title="Đang tải…" />;
  return (
    // Bản trên server thay bản đang giữ (`loaded` tăng) thì dựng lại trình soạn.
    <Editing key={loaded} id={id} full={full} onFull={setFull} onBack={onBack} />
  );
}

function Editing({ id, full, onFull, onBack }: { id: string; full: boolean; onFull: (full: boolean) => void; onBack: () => void }) {
  const title = useNotes((s) => s.docs[id]?.title ?? '');
  const conflict = useSyncExternalStore(subscribeNotes, () => saveStateOf(id) === 'conflict');
  const [initial] = useState(() => useNotes.getState().docs[id]);
  const editor = useEditor({
    extensions: EXTENSIONS,
    content: initial.content,
    editorProps: {
      attributes: { role: 'textbox', 'aria-multiline': 'true', 'aria-label': 'Nội dung note', class: 'note-content' },
    },
    onUpdate: ({ editor: current }) => useNotes.getState().edit(id, { content: current.getJSON() as RichDoc }),
  });
  const fullLabel = full ? 'Thoát toàn màn hình' : 'Toàn màn hình';

  return (
    <div data-fullscreen={full} className={`flex flex-col ${full ? 'fixed inset-0 z-45 bg-page' : 'h-full'}`}>
      <div className="flex shrink-0 items-center gap-2 border-b border-line bg-surface px-3 py-2">
        <Button variant="icon" size="sm" className="lg:hidden" aria-label="Quay lại danh sách" onClick={onBack}>
          <ArrowLeft className="size-5" />
        </Button>
        <input
          aria-label="Tiêu đề note"
          placeholder="Không có tiêu đề"
          maxLength={MAX_TITLE}
          // Note mới: bắt đầu từ tiêu đề.
          autoFocus={initial.title === ''}
          value={title}
          className="ui-focus-ring min-w-0 flex-1 rounded-md bg-transparent px-1 py-1 text-xl font-semibold"
          onChange={(event) => useNotes.getState().edit(id, { title: event.target.value })}
          onKeyDown={(event) => {
            if (event.key === 'Enter' && !event.nativeEvent.isComposing) editor.commands.focus();
          }}
        />
        {/* Toàn màn hình che mất thanh trạng thái ở đáy. */}
        {full && (
          <span className="shrink-0 text-xs text-secondary">
            <SaveStatus />
          </span>
        )}
        <ToolbarButton tone="primary" icon={<Save className="size-3.5" />} onClick={() => void save(id)}>
          Save
        </ToolbarButton>
        <Tooltip content={fullLabel}>
          <Button variant="icon" size="sm" aria-label={fullLabel} aria-pressed={full} onClick={() => onFull(!full)}>
            {full ? <FullscreenExit className="size-5" /> : <FullscreenEnter className="size-5" />}
          </Button>
        </Tooltip>
      </div>
      {conflict && (
        <div role="alert" className="flex shrink-0 flex-wrap items-center gap-2 border-b border-line bg-hover px-3 py-2 text-sm">
          <span className="font-semibold text-danger">Note đã được sửa hoặc xóa ở nơi khác.</span>
          <span className="text-secondary">Tải lại sẽ bỏ thay đổi đang có ở đây; muốn giữ thì chép ra trước.</span>
          <ToolbarButton onClick={() => void useNotes.getState().reload(id)}>Tải lại</ToolbarButton>
        </div>
      )}
      <EditorToolbar editor={editor} />
      <div className="min-h-0 flex-1 overflow-y-auto bg-page sm:p-3 lg:p-4">
        {/* Trang giấy: gồm cả cột số dòng, canh giữa khi vùng soạn rộng. */}
        <div className="ui-reading-content flex min-h-full border-line bg-editor [--ui-reading-width:72rem] sm:rounded-lg sm:border">
          <LineNumbers editor={editor} />
          <EditorContent editor={editor} className="flex min-w-0 flex-1 flex-col *:flex-1" />
        </div>
      </div>
    </div>
  );
}
