/**
 * Khung biểu đồ trong nội dung note. Trạng thái **Xem** (lăn chuột vẫn cuộn note) và **Sửa** (bấm vào khung).
 * Vùng vẽ tải riêng khi cần.
 */
import { NodeViewWrapper, useEditorState, type NodeViewProps } from '@tiptap/react';
import { lazy, Suspense, useEffect, useRef, useState, type ButtonHTMLAttributes, type CSSProperties, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react';
import { toCssPx } from '../../../../shared/lib/display';
import { Button } from '../../../../shared/ui/Button';
import { ArrowDown, ArrowUp, FullscreenEnter, FullscreenExit, LineSegment, LocateFixed, Pencil, RotateCcw, TextBoxIcon, Trash2, ZoomIn, ZoomOut } from '../../../../shared/ui/icons';
import { Tooltip } from '../../../../shared/ui/Tooltip';
import { LIMITS, type Diagram, type ShapeKind, type XY } from '../../domain/diagram';
import { addShape, addText, duplicateObject, removeObject, setBackground, setHeight } from '../../domain/diagramOps';
import { tintOf } from './colors';
import { ZOOM } from './view';
import { ColorAction } from './ObjectActions';
import { writeDiagram } from './diagramNode';
import { justInserted } from './justInserted';
import { canMove, keptState, moveTopLevel, peekKept, topLevelIndex, type KeptState } from './moveBlock';
import { SHAPES } from './shapeKinds';

const DiagramCanvas = lazy(() => import('./DiagramCanvas'));

const ICON = 'size-4';
const HEIGHT_STEP = 20;
const NUDGE = 20;


interface HeadButtonProps {
  label: string;
  onClick: () => void;
  pressed?: boolean;
  /** Lý do nút bị khóa; có giá trị thì khóa. */
  blocked?: string;
  children: ReactNode;
  /** Thuộc tính thêm cho nút (sự kiện con trỏ, phím…). */
  extra?: Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'onClick'>;
}

function HeadButton({ label, onClick, pressed, blocked, children, extra }: HeadButtonProps) {
  const button = (
    <Button {...extra} variant="icon" size="sm" aria-label={label} aria-pressed={pressed} disabled={!!blocked} className={`aria-pressed:bg-ink/15 ${extra?.className ?? ''}`} onClick={onClick}>
      {children}
    </Button>
  );
  // Nút bị khóa không nhận chuột: nhãn gắn vào khung bao.
  return <Tooltip content={blocked ?? label}>{blocked ? <span className="inline-flex">{button}</span> : button}</Tooltip>;
}

export function DiagramBlock({ editor, node, getPos, selected: blockSelected, deleteNode }: NodeViewProps) {
  const data = node.attrs.data as Diagram;
  // Dời khung có thể làm ProseMirror dựng lại khung: lấy lại trạng thái đã cất trước khi dời.
  const kept = useRef<KeptState | null | undefined>(undefined);
  if (kept.current === undefined) kept.current = peekKept(data);
  const [editing, setEditing] = useState(() => kept.current?.editing ?? justInserted.has(data));
  const [tool, setTool] = useState<'select' | 'line'>('select');
  const [picked, setPicked] = useState<string | null>(null);
  const [resizing, setResizing] = useState(false);
  const [fitSignal, setFitSignal] = useState(0);
  const [zoom, setZoom] = useState<{ op: 'in' | 'out' | 'reset'; n: number } | null>(null);
  const [zoomLevel, setZoomLevel] = useState(1);
  const [dragged, setDragged] = useState<number | null>(null);
  const [maximized, setMaximized] = useState(() => kept.current?.maximized ?? false);
  const [fill, setFill] = useState(0);
  const body = useRef<HTMLDivElement>(null);
  /** Bấm trúng khung (kể cả bảng nổi nằm ngoài trang nhưng là con của khung trong React). */
  const inside = useRef(false);
  const root = useRef<HTMLDivElement>(null);
  const centerRef = useRef<() => XY>(() => ({ x: 0, y: 0 }));
  const drag = useRef<{ y: number; height: number } | null>(null);

  // Đối tượng đang chọn có thể đã mất do hoàn tác.
  const exists = picked !== null && [...data.shapes, ...data.links, ...data.lines, ...(data.texts ?? [])].some((item) => item.id === picked);
  const selected = editing && exists ? picked : null;

  useEffect(() => {
    if (editing) root.current?.focus({ preventScroll: true });
  }, [editing]);

  // Bấm ra ngoài khung thì thoát sửa.
  useEffect(() => {
    if (!editing) return;
    // Pha bắt ở document chạy trước mọi xử lý bên trong (kể cả cái chặn nổi bọt); cờ do `onPointerDownCapture` của
    // khung đặt lại ngay sau đó, nên quyết định chờ một nhịp.
    const away = () => {
      inside.current = false;
      setTimeout(() => {
        if (inside.current) return;
        // Ô gõ chữ rời nét trước để ghi nội dung, nếu không ô bị gỡ khi chưa kịp ghi.
        const active = document.activeElement;
        if (active instanceof HTMLElement && root.current?.contains(active) && typing(active)) active.blur();
        setEditing(false);
      }, 0);
    };
    document.addEventListener('pointerdown', away, true);
    return () => document.removeEventListener('pointerdown', away, true);
  }, [editing]);

  // Toàn màn hình: vùng vẽ lấy hết chỗ còn lại dưới thanh khung.
  useEffect(() => {
    const element = body.current;
    if (!maximized || !element || typeof ResizeObserver === 'undefined') return;
    const measure = () => setFill(Math.floor(element.clientHeight));
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, [maximized]);

  const ownIndex = () => {
    const pos = getPos();
    return typeof pos === 'number' ? topLevelIndex(editor, pos) : -1;
  };
  // Lên, Xuống khóa theo vị trí hiện tại; tính lại sau mỗi thay đổi của note vì khối khác có thể được thêm, bớt.
  const movable = useEditorState({
    editor,
    selector: () => canMove(editor, ownIndex()),
    equalityFn: (a, b) => !!b && a.up === b.up && a.down === b.down,
  });
  const focusMove = (which: 'up' | 'down') => {
    const element = root.current?.isConnected ? root.current : null;
    element?.querySelector<HTMLButtonElement>(`button[data-move="${which}"]`)?.focus();
  };
  // Khung dựng lại ở chỗ mới thì trả focus cho nút đã bấm.
  useEffect(() => {
    if (kept.current?.focus) focusMove(kept.current.focus);
    keptState.delete(data);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /** Dời khung một dòng; ở đầu hoặc cuối thì không làm gì. */
  const moveBy = (direction: 'up' | 'down') => {
    const from = ownIndex();
    if (maximized || from < 0 || !canMove(editor, from)[direction]) return;
    const after = canMove(editor, direction === 'up' ? from - 1 : from + 1);
    // Nút vừa bấm bị khóa ở chỗ mới thì focus sang nút còn lại.
    const focus = after[direction] ? direction : direction === 'up' ? 'down' : 'up';
    keptState.set(data, { editing, maximized, focus, at: Date.now() });
    if (!moveTopLevel(editor, from, direction === 'up' ? from - 1 : from + 2)) {
      keptState.delete(data);
      return;
    }
    focusMove(focus);
  };
  const moveKeys = {
    onKeyDown: (event: KeyboardEvent) => {
      if (!event.altKey || (event.key !== 'ArrowUp' && event.key !== 'ArrowDown')) return;
      event.preventDefault();
      event.stopPropagation();
      moveBy(event.key === 'ArrowUp' ? 'up' : 'down');
    },
  };
  const zoomButtons = (
    <>
      <HeadButton label="Thu nhỏ" blocked={zoomLevel <= ZOOM.min ? 'Đã thu nhỏ tối đa' : undefined} onClick={() => setZoom((z) => ({ op: 'out', n: (z?.n ?? 0) + 1 }))}>
        <ZoomOut className={ICON} />
      </HeadButton>
      <HeadButton label="Về 100%" blocked={zoomLevel === 1 ? 'Đang ở 100%' : undefined} onClick={() => setZoom((z) => ({ op: 'reset', n: (z?.n ?? 0) + 1 }))}>
        <RotateCcw className={ICON} />
      </HeadButton>
      <HeadButton label="Phóng to" blocked={zoomLevel >= ZOOM.max ? 'Đã phóng to tối đa' : undefined} onClick={() => setZoom((z) => ({ op: 'in', n: (z?.n ?? 0) + 1 }))}>
        <ZoomIn className={ICON} />
      </HeadButton>
    </>
  );
  const moveButtons = (
    <>
      <HeadButton label="Di chuyển lên" blocked={maximized ? 'Thoát toàn màn hình để di chuyển' : movable.up ? undefined : 'Đã ở đầu note'} onClick={() => moveBy('up')} extra={{ ...moveKeys, 'data-move': 'up' } as ButtonHTMLAttributes<HTMLButtonElement>}>
        <ArrowUp className={ICON} />
      </HeadButton>
      <HeadButton label="Di chuyển xuống" blocked={maximized ? 'Thoát toàn màn hình để di chuyển' : movable.down ? undefined : 'Đã ở cuối note'} onClick={() => moveBy('down')} extra={{ ...moveKeys, 'data-move': 'down' } as ButtonHTMLAttributes<HTMLButtonElement>}>
        <ArrowDown className={ICON} />
      </HeadButton>
    </>
  );

  const commit = (next: Diagram) => {
    const pos = getPos();
    if (typeof pos === 'number') writeDiagram(editor, pos, next);
  };
  const select = (id: string | null) => {
    setPicked(id);
    if (id !== picked) setResizing(false);
  };

  const selectBlock = () => {
    const pos = getPos();
    if (typeof pos !== 'number') return;
    editor.commands.setNodeSelection(pos);
    editor.view.focus();
  };

  const add = (kind: ShapeKind) => {
    let center = centerRef.current();
    // Hình mới không nằm đè khít lên hình đã có.
    while (data.shapes.some((s) => Math.abs(s.x + s.w / 2 - center.x) < 1 && Math.abs(s.y + s.h / 2 - center.y) < 1))
      center = { x: center.x + NUDGE, y: center.y + NUDGE };
    const made = addShape(data, kind, center);
    if (!made) return;
    commit(made.diagram);
    setPicked(made.id);
    setResizing(false);
    setTool('select');
  };

  const addTextBox = () => {
    let center = centerRef.current();
    while ((data.texts ?? []).some((t) => Math.abs(t.x + t.w / 2 - center.x) < 1 && Math.abs(t.y + 20 - center.y) < 1))
      center = { x: center.x + NUDGE, y: center.y + NUDGE };
    const made = addText(data, center);
    if (!made) return;
    commit(made.diagram);
    setPicked(made.id);
    setResizing(false);
    setTool('select');
  };

  const typing = (target: EventTarget) => target instanceof HTMLElement && (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName));

  const remove = () => {
    if (selected === null) return;
    commit(removeObject(data, selected));
    setPicked(null);
  };
  const duplicate = () => {
    const made = selected === null ? null : duplicateObject(data, selected);
    if (!made) return;
    commit(made.diagram);
    setPicked(made.id);
  };
  /** Esc lui từng nấc: đổi cỡ, công cụ đường, chọn, toàn màn hình, rồi thoát sửa. */
  const back = () => {
    if (resizing) setResizing(false);
    else if (tool === 'line') setTool('select');
    else if (selected !== null) setPicked(null);
    else if (maximized) setMaximized(false);
    else setEditing(false);
  };

  const keys = (event: KeyboardEvent) => {
    // Hộp màu, bảng nổi đã xử lý phím này rồi (ví dụ Esc đóng hộp).
    if (event.defaultPrevented || !editing || typing(event.target)) return;
    const command = event.ctrlKey || event.metaKey;
    const key = event.key.toLowerCase();
    let handled = true;
    if (event.key === 'Escape') back();
    else if (event.key === 'Delete' || event.key === 'Backspace') remove();
    else if (command && key === 'z' && !event.shiftKey) editor.commands.undo();
    else if (command && (key === 'y' || (key === 'z' && event.shiftKey))) editor.commands.redo();
    else if (command && key === 'd') duplicate();
    else handled = false;
    if (handled) event.preventDefault();
  };

  const height = dragged ?? data.height;
  const shownHeight = maximized && fill > 0 ? fill : height;
  const resize = (next: number) => {
    const resized = setHeight(data, next);
    if (resized.height !== data.height) commit(resized);
  };
  const dragTo = (event: PointerEvent) => setHeight(data, drag.current!.height + toCssPx(event.clientY - drag.current!.y)).height;
  const capped = data.shapes.length >= LIMITS.shapes ? `Đã đủ ${LIMITS.shapes} hình` : undefined;
  const cappedTexts = (data.texts?.length ?? 0) >= LIMITS.texts ? `Đã đủ ${LIMITS.texts} ô chữ` : undefined;

  return (
    <NodeViewWrapper>
      <div
        ref={root}
        role="group"
        aria-label="Biểu đồ"
        tabIndex={-1}
        data-diagram-block
        data-fullscreen={maximized}
        style={data.bg ? ({ '--frame-bg': tintOf(data.bg) } as CSSProperties) : undefined}
        // Nền mặc định trong suốt; toàn màn hình phủ kín nên có nền theme, màu nền khung (nếu có) phủ lên trên.
        className={`border border-dashed bg-[var(--frame-bg,transparent)] outline-none ${maximized ? 'fixed inset-0 z-50 flex flex-col bg-surface bg-[linear-gradient(var(--frame-bg,transparent),var(--frame-bg,transparent))]' : 'overflow-hidden rounded-lg'} ${editing || blockSelected ? 'border-focus' : 'border-line'}`}
        onPointerDownCapture={() => {
          inside.current = true;
        }}
        onKeyDown={keys}
      >
        <div data-diagram-head className="flex flex-wrap items-center gap-1 border-b border-line bg-bar px-2 py-1">
          <Tooltip content="Chọn cả khối để chép, cắt">
            <button
              type="button"
              className="mr-2 cursor-pointer rounded px-1 text-xs font-semibold text-secondary focus-visible:ring-2 focus-visible:ring-offset-1 focus-visible:ring-focus focus-visible:ring-offset-surface focus-visible:outline-none"
              onClick={selectBlock}
            >
              Biểu đồ
            </button>
          </Tooltip>
          {editing ? (
            <>
              {SHAPES.map(({ kind, label, icon }) => (
                <HeadButton key={kind} label={label} blocked={capped} onClick={() => add(kind)}>
                  {icon}
                </HeadButton>
              ))}
              <HeadButton label="Textbox" blocked={cappedTexts} onClick={addTextBox}>
                <TextBoxIcon className={ICON} />
              </HeadButton>
              <HeadButton label="Vẽ đường thẳng" pressed={tool === 'line'} onClick={() => setTool(tool === 'line' ? 'select' : 'line')}>
                <LineSegment className={ICON} />
              </HeadButton>
              <span className="flex-1" />
              {zoomButtons}
              {moveButtons}
              <ColorAction label="Màu nền khung" value={data.bg ?? null} emptyWhenNone onChange={(color) => commit(setBackground(data, color))} />
              <HeadButton label="Vừa khung" onClick={() => setFitSignal((n) => n + 1)}>
                <LocateFixed className={ICON} />
              </HeadButton>
              <HeadButton label={maximized ? 'Thoát toàn màn hình biểu đồ' : 'Toàn màn hình biểu đồ'} pressed={maximized} onClick={() => setMaximized(!maximized)}>
                {maximized ? <FullscreenExit className={ICON} /> : <FullscreenEnter className={ICON} />}
              </HeadButton>
              <HeadButton label="Xóa biểu đồ" onClick={deleteNode}>
                <Trash2 className={ICON} />
              </HeadButton>
            </>
          ) : (
            <>
              <span className="flex-1" />
              {zoomButtons}
              {moveButtons}
              <HeadButton label="Sửa biểu đồ" onClick={() => setEditing(true)}>
                <Pencil className={ICON} />
              </HeadButton>
            </>
          )}
        </div>
        <div ref={body} className={maximized ? 'min-h-0 flex-1' : ''} onPointerDownCapture={() => setEditing(true)}>
          <Suspense fallback={<div className="p-3 text-sm text-secondary" style={{ height: shownHeight }}>Đang tải…</div>}>
            <DiagramCanvas
              data={data}
              viewHeight={shownHeight}
              editing={editing}
              tool={editing ? tool : 'select'}
              selected={selected}
              resizing={resizing && selected !== null}
              fitSignal={fitSignal}
              zoom={zoom}
              onZoom={setZoomLevel}
              centerRef={centerRef}
              onChange={commit}
              onSelect={select}
              onResizing={setResizing}
              onToolDone={() => setTool('select')}
            />
          </Suspense>
        </div>
        {editing && !maximized && (
          <div
            role="separator"
            aria-orientation="horizontal"
            aria-label="Đổi chiều cao khung"
            aria-valuenow={height}
            aria-valuemin={LIMITS.minHeight}
            aria-valuemax={LIMITS.maxHeight}
            tabIndex={0}
            className="flex h-3 cursor-ns-resize touch-none items-center justify-center border-t border-line bg-bar focus-visible:ring-2 focus-visible:ring-offset-1 focus-visible:ring-focus focus-visible:ring-offset-surface focus-visible:outline-none"
            onPointerDown={(event) => {
              if (event.button !== 0) return;
              event.preventDefault();
              event.currentTarget.setPointerCapture?.(event.pointerId);
              drag.current = { y: event.clientY, height: data.height };
            }}
            onPointerMove={(event) => {
              if (drag.current) setDragged(dragTo(event));
            }}
            onPointerUp={(event) => {
              if (!drag.current) return;
              const next = dragTo(event);
              drag.current = null;
              setDragged(null);
              resize(next);
            }}
            onKeyDown={(event) => {
              if (event.key !== 'ArrowUp' && event.key !== 'ArrowDown') return;
              event.preventDefault();
              resize(data.height + (event.key === 'ArrowDown' ? HEIGHT_STEP : -HEIGHT_STEP));
            }}
          >
            <span aria-hidden className="h-0.5 w-8 rounded-full bg-line-strong" />
          </div>
        )}
      </div>
    </NodeViewWrapper>
  );
}
