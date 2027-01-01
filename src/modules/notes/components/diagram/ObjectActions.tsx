/** Nội dung các bảng nổi của đối tượng trong biểu đồ. */
import * as Popover from '@radix-ui/react-popover';
import type { ReactNode, Ref } from 'react';
import { Button } from '../../../../shared/ui/Button';
import { ColorSwatches } from '../../../../shared/ui/ColorSwatches';
import { ArrowLeft, ArrowRight, ArrowsHorizontal, Bold, Copy, Diagram, Italic, Minus, Plus, Resize, TextSize, Trash2, Underline } from '../../../../shared/ui/icons';
import { Tooltip } from '../../../../shared/ui/Tooltip';
import { FONT, fontSize, type DiagramColor, type Ends, type Formatted, type Line, type Link, type Shape, type ShapeKind, type TextBox } from '../../domain/diagram';
import type { TextFormat } from '../../domain/diagramOps';
import { COLOR_OPTIONS, inkOf } from './colors';
import { SHAPES } from './shapeKinds';

const ICON = 'size-4';

/** Khung bảng nổi. */
export function ActionBar({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div
      role="toolbar"
      aria-label={label}
      className="nodrag nopan pointer-events-auto flex items-center gap-0.5 rounded-full border border-line bg-surface p-0.5 shadow-md"
      // Bảng là con (trong React) của hình hay đường: không chặn thì bấm nút cũng là bấm lại đối tượng đó.
      onClick={(event) => event.stopPropagation()}
      onDoubleClick={(event) => event.stopPropagation()}
    >
      {children}
    </div>
  );
}

interface ActionProps {
  label: string;
  onClick?: () => void;
  pressed?: boolean;
  disabled?: boolean;
  children: ReactNode;
  ref?: Ref<HTMLButtonElement>;
}

export function Action({ label, pressed, children, ...rest }: ActionProps) {
  return (
    <Tooltip content={label}>
      <Button {...rest} variant="icon" size="sm" aria-label={label} aria-pressed={pressed} className="aria-pressed:bg-ink/15">
        {children}
      </Button>
    </Tooltip>
  );
}

export function ColorAction({
  label,
  value,
  onChange,
  emptyWhenNone,
  glyph,
}: {
  label: string;
  value: DiagramColor | null;
  onChange: (color: DiagramColor | null) => void;
  /** Không màu thì nút hiện vòng rỗng (nền khung) thay vì chấm màu chữ chính (viền, nền hình). */
  emptyWhenNone?: boolean;
  /** Có thì nút hiện chữ này tô màu đang chọn (màu chữ) thay vì chấm màu. */
  glyph?: string;
}) {
  return (
    <Popover.Root>
      <Tooltip content={label}>
        <Popover.Trigger asChild>
          <Button variant="icon" size="sm" aria-label={label}>
            {glyph ? (
            <span aria-hidden className="text-sm leading-none font-bold underline decoration-2 underline-offset-2" style={{ color: inkOf(value) }}>
              {glyph}
            </span>
          ) : (
            <span aria-hidden className="size-4 rounded-full border border-line-strong" style={{ background: value || !emptyWhenNone ? inkOf(value) : 'transparent' }} />
            )}
          </Button>
        </Popover.Trigger>
      </Tooltip>
      <Popover.Portal>
        <Popover.Content sideOffset={6} collisionPadding={8} className="z-[60] rounded-lg border border-line bg-surface p-2 shadow-lg">
          {/* Chọn lại đúng màu đang có thì không ghi, để Ctrl+Z không mất một bước vô ích. */}
          <ColorSwatches label={label} value={value} options={COLOR_OPTIONS} onChange={(color) => (color ?? null) !== value && onChange(color as DiagramColor | null)} />
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}

function KindAction({ value, onChange }: { value: ShapeKind; onChange: (kind: ShapeKind) => void }) {
  return (
    <Popover.Root>
      <Tooltip content="Đổi hình">
        <Popover.Trigger asChild>
          <Button variant="icon" size="sm" aria-label="Đổi hình">
            <Diagram className={ICON} />
          </Button>
        </Popover.Trigger>
      </Tooltip>
      <Popover.Portal>
        <Popover.Content sideOffset={6} collisionPadding={8} className="z-[60] flex gap-0.5 rounded-full border border-line bg-surface p-0.5 shadow-lg">
          {SHAPES.map(({ kind, label, icon }) => (
            <Tooltip content={label} key={kind}>
              <Popover.Close asChild>
                <Button variant="icon" size="sm" aria-label={label} aria-pressed={kind === value} className="aria-pressed:bg-ink/15" onClick={() => onChange(kind)}>
                  {icon}
                </Button>
              </Popover.Close>
            </Tooltip>
          ))}
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}

interface ShapeActionsProps {
  shape: Shape;
  onKind: (kind: ShapeKind) => void;
  onColor: (patch: { stroke?: DiagramColor | null; fill?: DiagramColor | null }) => void;
  resizing: boolean;
  onResize: () => void;
  onDuplicate: () => void;
  onRemove: () => void;
}

export function ShapeActions({ shape, onKind, onColor, resizing, onResize, onDuplicate, onRemove }: ShapeActionsProps) {
  return (
    <ActionBar label="Hình">
      <KindAction value={shape.kind} onChange={onKind} />
      <ColorAction label="Màu viền" value={shape.stroke} onChange={(stroke) => onColor({ stroke })} />
      <ColorAction label="Màu nền" value={shape.fill} onChange={(fill) => onColor({ fill })} />
      <Action label="Resize" pressed={resizing} onClick={onResize}>
        <Resize className={ICON} />
      </Action>
      <Action label="Nhân bản" onClick={onDuplicate}>
        <Copy className={ICON} />
      </Action>
      <Action label="Xóa" onClick={onRemove}>
        <Trash2 className={ICON} />
      </Action>
    </ActionBar>
  );
}

interface TextFormatActionsProps {
  shape: Formatted;
  onFormat: (patch: TextFormat) => void;
  onStep: (direction: 1 | -1) => void;
}

/** Hàng định dạng chữ của hình: áp cho toàn bộ chữ trong hình. */
export function TextFormatActions({ shape, onFormat, onStep }: TextFormatActionsProps) {
  const size = fontSize(shape);
  return (
    <ActionBar label="Định dạng chữ">
      <Action label="Đậm" pressed={!!shape.bold} onClick={() => onFormat({ bold: !shape.bold })}>
        <Bold className={ICON} />
      </Action>
      <Action label="Nghiêng" pressed={!!shape.italic} onClick={() => onFormat({ italic: !shape.italic })}>
        <Italic className={ICON} />
      </Action>
      <Action label="Gạch chân" pressed={!!shape.underline} onClick={() => onFormat({ underline: !shape.underline })}>
        <Underline className={ICON} />
      </Action>
      <ColorAction label="Màu chữ" glyph="A" value={shape.ink ?? null} onChange={(ink) => onFormat({ ink })} />
      <Action label="Giảm cỡ chữ" disabled={size <= FONT.min} onClick={() => onStep(-1)}>
        <span aria-hidden className="inline-flex items-center">
          <TextSize className={ICON} />
          <Minus className="-ml-1 size-2.5" />
        </span>
      </Action>
      <Action label="Tăng cỡ chữ" disabled={size >= FONT.max} onClick={() => onStep(1)}>
        <span aria-hidden className="inline-flex items-center">
          <TextSize className={ICON} />
          <Plus className="-ml-1 size-2.5" />
        </span>
      </Action>
    </ActionBar>
  );
}

interface TextBoxActionsProps {
  box: TextBox;
  onBg: (color: DiagramColor | null) => void;
  onDuplicate: () => void;
  onRemove: () => void;
}

/** Bảng nổi của textbox (hàng định dạng chữ là `TextFormatActions`). */
export function TextBoxActions({ box, onBg, onDuplicate, onRemove }: TextBoxActionsProps) {
  return (
    <ActionBar label="Textbox">
      <ColorAction label="Màu nền ô" value={box.bg ?? null} emptyWhenNone onChange={onBg} />
      <Action label="Nhân bản" onClick={onDuplicate}>
        <Copy className={ICON} />
      </Action>
      <Action label="Xóa" onClick={onRemove}>
        <Trash2 className={ICON} />
      </Action>
    </ActionBar>
  );
}

const ENDS_ACTIONS: { ends: Ends; label: string; icon: ReactNode }[] = [
  { ends: 'none', label: 'Đường thẳng', icon: <Minus className={ICON} /> },
  { ends: 'end', label: 'Mũi tên phải', icon: <ArrowRight className={ICON} /> },
  { ends: 'start', label: 'Mũi tên trái', icon: <ArrowLeft className={ICON} /> },
  { ends: 'both', label: 'Hai đầu', icon: <ArrowsHorizontal className={ICON} /> },
];

interface StrokeActionsProps {
  ends: Ends;
  color: DiagramColor | null;
  onPatch: (patch: { ends?: Ends; color?: DiagramColor | null }) => void;
  onRemove: () => void;
}

/** Kiểu đầu, màu, xóa: dùng cho đường nối và đường rời. */
function StrokeActions({ ends, color, onPatch, onRemove }: StrokeActionsProps) {
  return (
    <>
      {ENDS_ACTIONS.map((option) => (
        <Action key={option.ends} label={option.label} pressed={option.ends === ends} onClick={() => onPatch({ ends: option.ends })}>
          {option.icon}
        </Action>
      ))}
      <ColorAction label="Màu đường" value={color} onChange={(next) => onPatch({ color: next })} />
      <Action label="Xóa" onClick={onRemove}>
        <Trash2 className={ICON} />
      </Action>
    </>
  );
}

export function LinkActions({ link, onPatch, onRemove }: { link: Link; onPatch: StrokeActionsProps['onPatch']; onRemove: () => void }) {
  return (
    <ActionBar label="Đường nối">
      <StrokeActions ends={link.ends} color={link.color} onPatch={onPatch} onRemove={onRemove} />
    </ActionBar>
  );
}

export function LineActions({ line, onPatch, onRemove }: { line: Line; onPatch: StrokeActionsProps['onPatch']; onRemove: () => void }) {
  return (
    <ActionBar label="Đường rời">
      <StrokeActions ends={line.ends} color={line.color} onPatch={onPatch} onRemove={onRemove} />
    </ActionBar>
  );
}
