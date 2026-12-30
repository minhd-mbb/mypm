/** Cột nội dung của folder đang chọn: folder con trước, note sau. */
import { useId, useRef, useState } from 'react';
import { formatDateTime } from '../../../shared/lib/dates';
import { EmptyState } from '../../../shared/ui/EmptyState';
import { FileText, Folder as FolderIcon, FolderPlus, Plus, type AppIcon } from '../../../shared/ui/icons';
import { SegmentedControl } from '../../../shared/ui/SegmentedControl';
import { ToolbarButton } from '../../../shared/ui/ToolbarButton';
import { Tooltip } from '../../../shared/ui/Tooltip';
import { canCreateIn, childrenOf } from '../domain/folders';
import { MAX_FOLDER_NAME, MAX_TITLE, type NoteSummary } from '../domain/types';
import { useFolders } from '../store/folders';
import { folderKey, useNotes } from '../store/notes';
import { useNotesView, type NoteSort } from '../store/view';
import { Breadcrumb } from './Breadcrumb';
import { dragProps, dropProps, type Target } from './moving';
import { RowMenu } from './RowMenu';

export const UNTITLED = 'Không có tiêu đề';
const label = (note: NoteSummary) => note.title || UNTITLED;

const ORDER: Record<NoteSort, (a: NoteSummary, b: NoteSummary) => number> = {
  name: (a, b) => label(a).localeCompare(label(b), 'vi'),
  // Chuỗi thời gian của server và của trình duyệt khác dạng, khác múi giờ: so theo thời điểm.
  updated: (a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt),
};

interface NoteListProps {
  folderId: string | null;
  noteId: string | null;
  onOpenFolder: (folderId: string | null) => void;
  onOpenNote: (noteId: string) => void;
  onCreateNote: () => void;
  onMove: (target: Target, to: string | null) => void;
  onMoveRequest: (target: Target) => void;
  onRemoveRequest: (target: Target) => void;
}

export function NoteList({
  folderId,
  noteId,
  onOpenFolder,
  onOpenNote,
  onCreateNote,
  onMove,
  onMoveRequest,
  onRemoveRequest,
}: NoteListProps) {
  const folders = useFolders((s) => s.folders);
  const createFolder = useFolders((s) => s.create);
  const key = folderKey(folderId);
  const notes = useNotes((s) => s.lists[key]);
  const listState = useNotes((s) => s.listState[key]);
  const loadList = useNotes((s) => s.loadList);
  const sort = useNotesView((s) => s.sort);
  const setSort = useNotesView((s) => s.setSort);
  const [renaming, setRenaming] = useState<string | null>(null);
  const inside = childrenOf(folders, folderId);
  const sorted = [...(notes ?? [])].sort(ORDER[sort]);

  const row = (target: Target, name: string, icon: AppIcon, current: boolean, onOpen: () => void, updatedAt?: string) => (
    <Row
      key={target.id}
      target={target}
      name={name}
      icon={icon}
      current={current}
      updatedAt={updatedAt}
      renaming={renaming === target.id}
      onOpen={onOpen}
      onRename={() => setRenaming(target.id)}
      onRenamed={(value) => {
        setRenaming(null);
        if (value === null) return;
        if (target.kind === 'folder') void useFolders.getState().rename(target.id, value);
        else void useNotes.getState().rename(target.id, value);
      }}
      onMoveRequest={() => onMoveRequest(target)}
      onRemoveRequest={() => onRemoveRequest(target)}
      drop={target.kind === 'folder' ? dropProps(folders, target.id, onMove) : {}}
    />
  );

  return (
    <>
      <div className="flex shrink-0 flex-col gap-2 border-b border-line p-3">
        <div className="flex items-center gap-2">
          <Breadcrumb folders={folders} folderId={folderId} onOpen={onOpenFolder} />
          <div className="ml-auto flex shrink-0 items-center gap-1">
            {canCreateIn(folders, folderId) && (
              <Tooltip content="Folder mới">
                <ToolbarButton
                  aria-label="Folder mới"
                  icon={<FolderPlus className="size-3.5" />}
                  onClick={() => void createFolder(folderId).then(setRenaming)}
                />
              </Tooltip>
            )}
            <Tooltip content="Note mới">
              <ToolbarButton aria-label="Note mới" tone="primary" icon={<Plus className="size-3.5" />} onClick={onCreateNote} />
            </Tooltip>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span aria-hidden className="text-xs text-secondary">
            Sắp xếp
          </span>
          <SegmentedControl
            variant="toolbar"
            label="Sắp xếp theo"
            value={sort}
            options={[
              { value: 'name', label: 'Tên' },
              { value: 'updated', label: 'Ngày sửa' },
            ]}
            onChange={setSort}
          />
        </div>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto">
        <ul aria-label="Nội dung folder" className="p-1 empty:hidden">
          {inside.map((folder) =>
            row({ kind: 'folder', id: folder.id, name: folder.name, from: folderId }, folder.name, FolderIcon, false, () =>
              onOpenFolder(folder.id),
            ),
          )}
          {sorted.map((note) =>
            row(
              { kind: 'note', id: note.id, name: note.title, from: folderId },
              label(note),
              FileText,
              note.id === noteId,
              () => onOpenNote(note.id),
              note.updatedAt,
            ),
          )}
        </ul>
        {listState === 'loading' && <EmptyState tone="loading" title="Đang tải…" />}
        {listState === 'error' && (
          <EmptyState
            tone="error"
            title="Không tải được"
            description="Kiểm tra kết nối rồi thử lại."
            action={<ToolbarButton onClick={() => void loadList(folderId)}>Thử lại</ToolbarButton>}
          />
        )}
        {listState === 'ready' && inside.length + sorted.length === 0 && <EmptyState title="Folder trống" />}
      </div>
    </>
  );
}

interface RowProps {
  target: Target;
  name: string;
  icon: AppIcon;
  current: boolean;
  /** Chỉ note có: giờ cập nhật, hiện sau tiêu đề. */
  updatedAt?: string;
  renaming: boolean;
  onOpen: () => void;
  onRename: () => void;
  /** `null`: bỏ, không đổi. */
  onRenamed: (value: string | null) => void;
  onMoveRequest: () => void;
  onRemoveRequest: () => void;
  drop: Partial<ReturnType<typeof dropProps>>;
}

function Row({ target, name, icon: Icon, current, updatedAt, renaming, onOpen, onRename, onRenamed, onMoveRequest, onRemoveRequest, drop }: RowProps) {
  const [menu, setMenu] = useState(false);
  const nameId = useId();
  const timeId = useId();
  return (
    <li
      className={`flex items-center gap-1 rounded-md pr-1 ${current ? 'bg-selected' : 'hover:bg-hover'}`}
      {...(renaming ? {} : dragProps(target))}
      {...drop}
      onContextMenu={(event) => {
        if (renaming) return;
        event.preventDefault();
        setMenu(true);
      }}
    >
      {renaming ? (
        <RenameInput
          label={target.kind === 'folder' ? 'Tên folder' : 'Tên note'}
          maxLength={target.kind === 'folder' ? MAX_FOLDER_NAME : MAX_TITLE}
          initial={target.name}
          onDone={onRenamed}
        />
      ) : (
        <>
          <button
            type="button"
            aria-current={current ? 'true' : undefined}
            aria-labelledby={nameId}
            aria-describedby={updatedAt ? timeId : undefined}
            className="flex min-h-9 min-w-0 flex-1 cursor-pointer items-center gap-2 rounded-md px-2 text-left text-sm focus-visible:ring-2 focus-visible:ring-offset-1 focus-visible:ring-focus focus-visible:ring-offset-surface focus-visible:outline-none focus-visible:ring-inset pointer-coarse:min-h-11"
            onClick={onOpen}
          >
            <Icon className="size-4 shrink-0 text-secondary" />
            <span id={nameId} data-testid="row-name" className="truncate">
              {name}
            </span>
            {updatedAt && (
              <time id={timeId} dateTime={updatedAt} className="ml-auto shrink-0 text-xs text-secondary tabular-nums">
                {formatDateTime(updatedAt)}
              </time>
            )}
          </button>
          <RowMenu name={name} open={menu} onOpenChange={setMenu} onRename={onRename} onMove={onMoveRequest} onRemove={onRemoveRequest} />
        </>
      )}
    </li>
  );
}

/** Ô đổi tên tại chỗ: Enter hoặc rời ô thì nhận, Esc thì bỏ. */
function RenameInput({
  label: inputLabel,
  maxLength,
  initial,
  onDone,
}: {
  label: string;
  maxLength: number;
  initial: string;
  onDone: (value: string | null) => void;
}) {
  const [value, setValue] = useState(initial);
  const done = useRef(false);
  const finish = (result: string | null) => {
    if (done.current) return;
    done.current = true;
    onDone(result);
  };
  return (
    <input
      autoFocus
      aria-label={inputLabel}
      maxLength={maxLength}
      value={value}
      className="m-0.5 min-h-8 min-w-0 flex-1 rounded-md border border-line bg-surface px-2 text-sm focus-visible:ring-2 focus-visible:ring-offset-1 focus-visible:ring-focus focus-visible:ring-offset-surface focus-visible:outline-none"
      onFocus={(event) => event.target.select()}
      onChange={(event) => setValue(event.target.value)}
      onBlur={() => finish(value)}
      onKeyDown={(event) => {
        // Đang ghép chữ (bộ gõ) thì Enter là chốt chữ, chưa phải xong.
        if (event.nativeEvent.isComposing) return;
        if (event.key === 'Enter') finish(value);
        if (event.key === 'Escape') {
          event.stopPropagation();
          finish(null);
        }
      }}
    />
  );
}
