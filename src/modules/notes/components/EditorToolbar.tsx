/** Thanh định dạng. Nút không lấy focus khỏi trình soạn, nên vùng đang chọn giữ nguyên. */
import type { Editor } from '@tiptap/core';
import { useEditorState } from '@tiptap/react';
import { useState, type ReactNode } from 'react';
import { Dialog } from '../../../shared/ui/Dialog';
import {
  Bold,
  Code,
  Diagram,
  Italic,
  LinkSimple,
  ListBullets,
  ListChecks,
  ListNumbers,
  Minus,
  Quotes,
  Redo,
  Strikethrough,
  Table,
  Underline,
  Undo,
} from '../../../shared/ui/icons';
import { ToolbarButton } from '../../../shared/ui/ToolbarButton';
import { Tooltip } from '../../../shared/ui/Tooltip';
import { isSafeHref } from '../domain/content';

interface Command {
  label: string;
  /** Chữ hoặc icon hiện trên nút. */
  face: ReactNode;
  run: () => void;
  /** Có giá trị (kể cả `false`) thì là nút bật tắt. */
  active?: boolean;
  disabled?: boolean;
}

const ICON = 'size-4';

export function EditorToolbar({ editor }: { editor: Editor }) {
  const [linking, setLinking] = useState(false);
  const at = useEditorState({
    editor,
    selector: ({ editor: e }) => ({
      undo: e.can().undo(),
      redo: e.can().redo(),
      paragraph: e.isActive('paragraph'),
      h1: e.isActive('heading', { level: 1 }),
      h2: e.isActive('heading', { level: 2 }),
      h3: e.isActive('heading', { level: 3 }),
      bold: e.isActive('bold'),
      italic: e.isActive('italic'),
      underline: e.isActive('underline'),
      strike: e.isActive('strike'),
      bullet: e.isActive('bulletList'),
      ordered: e.isActive('orderedList'),
      task: e.isActive('taskList'),
      quote: e.isActive('blockquote'),
      code: e.isActive('codeBlock'),
      link: e.isActive('link'),
      table: e.isActive('table'),
    }),
  });
  const chain = () => editor.chain().focus();

  const groups: { name: string; commands: Command[] }[] = [
    { name: 'Lịch sử', commands: [
      { label: 'Hoàn tác', face: <Undo className={ICON} />, run: () => chain().undo().run(), disabled: !at.undo },
      { label: 'Làm lại', face: <Redo className={ICON} />, run: () => chain().redo().run(), disabled: !at.redo },
    ] },
    { name: 'Kiểu đoạn', commands: [
      { label: 'Đoạn văn', face: 'Đoạn', run: () => chain().setParagraph().run(), active: at.paragraph },
      { label: 'Tiêu đề 1', face: 'H1', run: () => chain().toggleHeading({ level: 1 }).run(), active: at.h1 },
      { label: 'Tiêu đề 2', face: 'H2', run: () => chain().toggleHeading({ level: 2 }).run(), active: at.h2 },
      { label: 'Tiêu đề 3', face: 'H3', run: () => chain().toggleHeading({ level: 3 }).run(), active: at.h3 },
    ] },
    { name: 'Kiểu chữ', commands: [
      { label: 'Đậm', face: <Bold className={ICON} />, run: () => chain().toggleBold().run(), active: at.bold },
      { label: 'Nghiêng', face: <Italic className={ICON} />, run: () => chain().toggleItalic().run(), active: at.italic },
      { label: 'Gạch chân', face: <Underline className={ICON} />, run: () => chain().toggleUnderline().run(), active: at.underline },
      { label: 'Gạch ngang', face: <Strikethrough className={ICON} />, run: () => chain().toggleStrike().run(), active: at.strike },
    ] },
    { name: 'Khối', commands: [
      { label: 'Danh sách chấm', face: <ListBullets className={ICON} />, run: () => chain().toggleBulletList().run(), active: at.bullet },
      { label: 'Danh sách số', face: <ListNumbers className={ICON} />, run: () => chain().toggleOrderedList().run(), active: at.ordered },
      { label: 'Danh sách việc', face: <ListChecks className={ICON} />, run: () => chain().toggleTaskList().run(), active: at.task },
      { label: 'Trích dẫn', face: <Quotes className={ICON} />, run: () => chain().toggleBlockquote().run(), active: at.quote },
      { label: 'Khối mã', face: <Code className={ICON} />, run: () => chain().toggleCodeBlock().run(), active: at.code },
    ] },
    { name: 'Chèn', commands: [
      { label: 'Liên kết', face: <LinkSimple className={ICON} />, run: () => setLinking(true), active: at.link },
      { label: 'Đường kẻ', face: <Minus className={ICON} />, run: () => chain().setHorizontalRule().run() },
      {
        label: 'Chèn bảng',
        face: <Table className={ICON} />,
        run: () => chain().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run(),
        disabled: at.table,
      },
      { label: 'Chèn biểu đồ', face: <Diagram className={ICON} />, run: () => chain().insertDiagram().run() },
    ] },
  ];
  const table: Command[] = [
    { label: 'Thêm dòng', face: 'Thêm dòng', run: () => chain().addRowAfter().run() },
    { label: 'Xóa dòng', face: 'Xóa dòng', run: () => chain().deleteRow().run() },
    { label: 'Thêm cột', face: 'Thêm cột', run: () => chain().addColumnAfter().run() },
    { label: 'Xóa cột', face: 'Xóa cột', run: () => chain().deleteColumn().run() },
    { label: 'Gộp ô', face: 'Gộp ô', run: () => chain().mergeCells().run() },
    { label: 'Tách ô', face: 'Tách ô', run: () => chain().splitCell().run() },
    { label: 'Dòng tiêu đề', face: 'Dòng tiêu đề', run: () => chain().toggleHeaderRow().run() },
    { label: 'Xóa bảng', face: 'Xóa bảng', run: () => chain().deleteTable().run() },
  ];
  if (at.table) groups.push({ name: 'Bảng', commands: table });

  return (
    <>
      {/* Hộp thoại nằm ngoài thanh công cụ: sự kiện React đi xuyên portal, mousedown sẽ bị chặn theo. */}
      {linking && <LinkDialog editor={editor} onClose={() => setLinking(false)} />}
      <div
        role="toolbar"
        aria-label="Định dạng"
        className="shrink-0 border-b border-line bg-surface px-3 py-1"
        onMouseDown={(event) => event.preventDefault()}
      >
        {/*
         * Vạch chia vẽ trong khe trước mỗi nhóm. Nhóm đứng đầu hàng (kể cả khi xuống dòng) có vạch nằm ngoài
         * khung cắt nên không hiện; khung chừa 3px cho viền focus.
         */}
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 [clip-path:inset(-3px)]">
          {groups.map(({ name, commands }) => (
            <div
              key={name}
              role="group"
              aria-label={name}
              className="relative flex flex-wrap items-center gap-0.5 before:absolute before:inset-y-1 before:-left-[5px] before:border-l before:border-line-strong"
            >
              {commands.map(({ label, face, run, active, disabled }) => (
                <Tooltip key={label} content={label}>
                  <ToolbarButton aria-label={label} aria-pressed={active} disabled={disabled} onClick={run}>
                    {face}
                  </ToolbarButton>
                </Tooltip>
              ))}
            </div>
          ))}
        </div>
      </div>
    </>
  );
}

/** Địa chỉ thiếu giao thức thì coi là `https`. */
const complete = (value: string) => (/^[a-z][a-z\d+.-]*:/i.test(value) ? value : `https://${value}`);

function LinkDialog({ editor, onClose }: { editor: Editor; onClose: () => void }) {
  const current = (editor.getAttributes('link').href as string | undefined) ?? '';
  const [value, setValue] = useState(current);
  const [error, setError] = useState('');
  const chain = () => editor.chain().focus().extendMarkRange('link');

  const save = () => {
    const href = complete(value.trim());
    if (!value.trim() || !isSafeHref(href)) return setError('Chỉ nhận địa chỉ http, https hoặc mailto.');
    // Không chọn chữ nào và không đứng trong liên kết: chèn chính địa chỉ làm chữ.
    if (editor.state.selection.empty && !editor.isActive('link')) {
      chain().insertContent({ type: 'text', text: href, marks: [{ type: 'link', attrs: { href } }] }).run();
    } else chain().setLink({ href }).run();
    onClose();
  };

  return (
    <Dialog
      open
      onClose={onClose}
      title="Liên kết"
      actions={[
        { label: 'Hủy' },
        ...((current ? [{ label: 'Gỡ liên kết', onClick: () => void chain().unsetLink().run() }] : []) as []),
        { label: 'Lưu liên kết', variant: 'primary', onClick: save, closeOnClick: false },
      ]}
    >
      <label className="flex flex-col gap-1 text-sm">
        Địa chỉ liên kết
        <input
          autoFocus
          value={value}
          className="ui-field min-h-10 px-2"
          onChange={(event) => {
            setValue(event.target.value);
            setError('');
          }}
          onKeyDown={(event) => {
            if (event.key === 'Enter' && !event.nativeEvent.isComposing) save();
          }}
        />
      </label>
      {error && (
        <p role="alert" className="mt-1 text-sm text-danger">
          {error}
        </p>
      )}
    </Dialog>
  );
}
