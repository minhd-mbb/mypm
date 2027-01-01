/** Thanh bên của Notes: một cây gồm folder và note, kèm hàng sắp xếp và nút tạo mới. */
import { useId, useRef, useState, type ReactNode } from 'react';
import { formatDateTime } from '../../../shared/lib/dates';
import { treeGuides, type TreeGuide } from '../../../shared/lib/treeGuides';
import { FileText, Folder as FolderIcon, FolderPlus, Notebook, Plus, type AppIcon } from '../../../shared/ui/icons';
import { SegmentedControl } from '../../../shared/ui/SegmentedControl';
import { ToolbarButton } from '../../../shared/ui/ToolbarButton';
import { Tooltip } from '../../../shared/ui/Tooltip';
import { TreeGuides } from '../../../shared/ui/TreeGuides';
import { canCreateIn, childrenOf, pathTo } from '../domain/folders';
import { MAX_FOLDER_NAME, MAX_TITLE, type Folder, type NoteSummary } from '../domain/types';
import { useFolders } from '../store/folders';
import { folderKey, useNotes } from '../store/notes';
import { useNotesView, type NoteSort } from '../store/view';
import { dragProps, dropProps, type Target } from './moving';
import { RowMenu } from './RowMenu';

export const UNTITLED = 'Không có tiêu đề';
const label = (note: NoteSummary) => note.title || UNTITLED;

const ORDER: Record<NoteSort, (a: NoteSummary, b: NoteSummary) => number> = {
  name: (a, b) => label(a).localeCompare(label(b), 'vi'),
  // Chuỗi thời gian của server và của trình duyệt khác dạng, khác múi giờ: so theo thời điểm.
  updated: (a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt),
};

type Entry =
  | { kind: 'root'; depth: number }
  | { kind: 'folder'; depth: number; folder: Folder }
  | { kind: 'note'; depth: number; note: NoteSummary; folderId: string | null }
  | { kind: 'status'; depth: number; folderId: string | null; state: 'loading' | 'error' | 'empty' };

export interface NoteTreeProps {
  /** Folder trong địa chỉ: đang được chọn, nơi tạo mới. */
  folderId: string | null;
  noteId: string | null;
  onOpenFolder: (folderId: string | null) => void;
  onOpenNote: (folderId: string | null, noteId: string) => void;
  onCreateNote: () => void;
  onMove: (target: Target, to: string | null) => void;
  onMoveRequest: (target: Target) => void;
  onRemoveRequest: (target: Target) => void;
}

export function NoteTree({
  folderId,
  noteId,
  onOpenFolder,
  onOpenNote,
  onCreateNote,
  onMove,
  onMoveRequest,
  onRemoveRequest,
}: NoteTreeProps) {
  const folders = useFolders((s) => s.folders);
  const createFolder = useFolders((s) => s.create);
  const lists = useNotes((s) => s.lists);
  const listState = useNotes((s) => s.listState);
  const loadList = useNotes((s) => s.loadList);
  const opened = useNotesView((s) => s.opened);
  const toggle = useNotesView((s) => s.toggle);
  const reveal = useNotesView((s) => s.reveal);
  const sort = useNotesView((s) => s.sort);
  const setSort = useNotesView((s) => s.setSort);
  const [renaming, setRenaming] = useState<string | null>(null);

  const entries: Entry[] = [{ kind: 'root', depth: 0 }];
  /** Nội dung của một folder đang mở: folder con trước, note sau, rồi tới trạng thái của danh sách. */
  const walk = (parentId: string | null, depth: number) => {
    const children = childrenOf(folders, parentId);
    for (const folder of children) {
      entries.push({ kind: 'folder', depth, folder });
      if (opened[folder.id]) walk(folder.id, depth + 1);
    }
    const key = folderKey(parentId);
    const notes = [...(lists[key] ?? [])].sort(ORDER[sort]);
    for (const note of notes) entries.push({ kind: 'note', depth, note, folderId: parentId });
    const state = listState[key];
    if (state === 'error') entries.push({ kind: 'status', depth, folderId: parentId, state: 'error' });
    else if (state !== 'ready') entries.push({ kind: 'status', depth, folderId: parentId, state: 'loading' });
    else if (!notes.length && !children.length) entries.push({ kind: 'status', depth, folderId: parentId, state: 'empty' });
  };
  walk(null, 1);
  const guides = treeGuides(entries.map((entry) => entry.depth));

  const where = folders.find((f) => f.id === folderId)?.name ?? 'Notes';

  const newFolder = () =>
    void createFolder(folderId).then((id) => {
      if (!id) return;
      reveal(pathTo(useFolders.getState().folders, folderId).map((f) => f.id));
      setRenaming(id);
    });

  const row = (target: Target) => ({
    target,
    renaming: renaming === target.id,
    onRename: () => setRenaming(target.id),
    onRenamed: (value: string | null) => {
      setRenaming(null);
      if (value === null) return;
      if (target.kind === 'folder') void useFolders.getState().rename(target.id, value);
      else void useNotes.getState().rename(target.id, value);
    },
    onMoveRequest: () => onMoveRequest(target),
    onRemoveRequest: () => onRemoveRequest(target),
  });

  return (
    <>
      <div className="sticky top-0 z-10 flex flex-wrap items-center gap-x-2 gap-y-1 border-b border-line bg-surface px-3 py-2">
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
        <div className="ml-auto flex shrink-0 items-center gap-1">
          {canCreateIn(folders, folderId) && (
            <Tooltip content={`Folder mới trong ${where}`}>
              <ToolbarButton aria-label="Folder mới" icon={<FolderPlus className="size-3.5" />} onClick={newFolder} />
            </Tooltip>
          )}
          <Tooltip content={`Note mới trong ${where}`}>
            <ToolbarButton aria-label="Note mới" tone="primary" icon={<Plus className="size-3.5" />} onClick={onCreateNote} />
          </Tooltip>
        </div>
      </div>
      <ul aria-label="Cây folder" className="py-2 pr-2 pl-1">
        {entries.map((entry, index) => {
          const guide = guides[index];
          if (entry.kind === 'root') {
            const selected = folderId === null;
            return (
              <li key="root" className={`relative flex items-center rounded-md ${selected && !noteId ? 'bg-selected' : 'hover:bg-hover'}`} {...dropProps(folders, null, onMove)}>
                <TreeGuides {...guide} />
                <button
                  type="button"
                  aria-current={selected ? 'page' : undefined}
                  className={`${ROW_BUTTON} ${selected ? 'font-semibold' : ''}`}
                  onClick={() => onOpenFolder(null)}
                >
                  <Notebook className="size-4 shrink-0 text-secondary" />
                  <span className="ui-truncate">Notes</span>
                </button>
              </li>
            );
          }
          if (entry.kind === 'folder') {
            const { id, name, parentId, noteCount } = entry.folder;
            return (
              <Row
                key={id}
                {...row({ kind: 'folder', id, name, from: parentId })}
                name={name}
                icon={FolderIcon}
                guide={guide}
                open={!!opened[id]}
                onToggle={() => toggle(id)}
                selected={folderId === id}
                highlighted={folderId === id && !noteId}
                count={noteCount}
                onOpen={() => onOpenFolder(id)}
                drop={dropProps(folders, id, onMove)}
              />
            );
          }
          if (entry.kind === 'note') {
            const { note } = entry;
            return (
              <Row
                key={note.id}
                {...row({ kind: 'note', id: note.id, name: note.title, from: entry.folderId })}
                name={label(note)}
                icon={FileText}
                guide={guide}
                selected={note.id === noteId}
                highlighted={note.id === noteId}
                updatedAt={note.updatedAt}
                onOpen={() => onOpenNote(entry.folderId, note.id)}
              />
            );
          }
          return (
            <li key={`status-${folderKey(entry.folderId)}`} className="relative flex min-h-8 items-center">
              <TreeGuides {...guide} />
              <span className="flex min-w-0 flex-1 flex-wrap items-center gap-2 px-2 text-xs text-secondary">
                {entry.state === 'loading' ? 'Đang tải…' : entry.state === 'empty' ? 'Folder trống' : 'Không tải được.'}
                {entry.state === 'error' && <ToolbarButton onClick={() => void loadList(entry.folderId)}>Thử lại</ToolbarButton>}
              </span>
            </li>
          );
        })}
      </ul>
    </>
  );
}

const ROW_BUTTON =
  'ui-focus-ring flex min-h-8 min-w-0 flex-1 cursor-pointer items-center gap-2 rounded-md px-2 py-1 text-left text-sm focus-visible:-outline-offset-2 pointer-coarse:min-h-11';

interface RowProps {
  target: Target;
  name: string;
  icon: AppIcon;
  guide: TreeGuide;
  /** Chỉ folder có: đang mở hay đóng. */
  open?: boolean;
  onToggle?: () => void;
  /** Folder trong địa chỉ, hoặc note đang mở. */
  selected: boolean;
  /** Nền chọn: chỉ một dòng, ưu tiên note đang mở. */
  highlighted: boolean;
  /** Folder: số note nằm trực tiếp. */
  count?: number;
  /** Note: giờ cập nhật, hiện dưới tên. */
  updatedAt?: string;
  renaming: boolean;
  onOpen: () => void;
  onRename: () => void;
  /** `null`: bỏ, không đổi. */
  onRenamed: (value: string | null) => void;
  onMoveRequest: () => void;
  onRemoveRequest: () => void;
  drop?: ReturnType<typeof dropProps>;
}

function Row({
  target,
  name,
  icon: Icon,
  guide,
  open,
  onToggle,
  selected,
  highlighted,
  count,
  updatedAt,
  renaming,
  onOpen,
  onRename,
  onRenamed,
  onMoveRequest,
  onRemoveRequest,
  drop,
}: RowProps) {
  const [menu, setMenu] = useState(false);
  const nameId = useId();
  const detailId = useId();
  const isFolder = target.kind === 'folder';

  let detail: ReactNode = null;
  if (updatedAt) {
    detail = (
      <time id={detailId} dateTime={updatedAt} className="block text-xs font-normal text-secondary tabular-nums">
        {formatDateTime(updatedAt)}
      </time>
    );
  } else if (count) {
    detail = (
      <span id={detailId} className="sr-only">
        {count} note
      </span>
    );
  }

  return (
    <li
      className={`relative flex items-center gap-1 rounded-md pr-1 ${highlighted ? 'bg-selected' : 'hover:bg-hover'}`}
      {...(renaming ? {} : dragProps(target))}
      {...drop}
      onContextMenu={(event) => {
        if (renaming) return;
        event.preventDefault();
        setMenu(true);
      }}
    >
      <TreeGuides {...guide} open={open} onToggle={onToggle} label={name} />
      {renaming ? (
        <RenameInput
          label={isFolder ? 'Tên folder' : 'Tên note'}
          maxLength={isFolder ? MAX_FOLDER_NAME : MAX_TITLE}
          initial={target.name}
          onDone={onRenamed}
        />
      ) : (
        <>
          <button
            type="button"
            aria-current={selected ? (isFolder ? 'page' : 'true') : undefined}
            aria-labelledby={nameId}
            aria-describedby={detail ? detailId : undefined}
            className={`${ROW_BUTTON} ${selected ? 'font-semibold' : ''}`}
            onClick={onOpen}
          >
            <Icon className="size-4 shrink-0 text-secondary" />
            <span className="min-w-0 flex-1">
              <span id={nameId} data-testid="row-name" title={name} className={isFolder ? 'ui-truncate block' : 'line-clamp-2 wrap-anywhere'}>
                {name}
              </span>
              {detail}
            </span>
            {!!count && (
              <span aria-hidden className="shrink-0 text-xs font-normal text-secondary tabular-nums">
                {count}
              </span>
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
      className="ui-field m-0.5 min-h-8 min-w-0 flex-1 px-2 text-sm"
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
