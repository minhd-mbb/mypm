/** Một ô chữ tự do trên vùng vẽ: không có điểm nối, cao theo chữ. */
import { NodeToolbar, Position, type Node, type NodeProps } from '@xyflow/react';
import type { CSSProperties } from 'react';
import type { TextBox } from '../../domain/diagram';
import { duplicateObject, formatText, patchText, removeObject, resizeText, stepTextFont } from '../../domain/diagramOps';
import { tintOf } from './colors';
import { useDiagram } from './context';
import { TextBoxActions, TextFormatActions } from './ObjectActions';
import { shapeTextStyle } from './shapeText';
import { TextEdit } from './TextEdit';
import { useDragPoint } from './useDragPoint';

export type TextBoxFlowNode = Node<{ box: TextBox }, 'text'>;

/** Gợi ý ở ô còn trống khi đang sửa. */
const PLACEHOLDER = 'Nhập chữ';

function Toolbar({ box }: { box: TextBox }) {
  const { data, editing, selected, typing, commit, select } = useDiagram();
  const copy = () => {
    const made = duplicateObject(data, box.id);
    if (!made) return;
    commit(made.diagram);
    select(made.id);
  };
  return (
    <NodeToolbar isVisible={editing && selected === box.id && typing !== box.id} position={Position.Top} offset={12}>
      <div className="flex flex-col items-center gap-1">
        <TextBoxActions
          box={box}
          onBg={(bg) => commit(patchText(data, box.id, { bg }))}
          onDuplicate={copy}
          onRemove={() => {
            commit(removeObject(data, box.id));
            select(null);
          }}
        />
        <TextFormatActions
          shape={box}
          onFormat={(patch) => commit(formatText(data, box.id, patch))}
          onStep={(direction) => commit(stepTextFont(data, box.id, direction))}
        />
      </div>
    </NodeToolbar>
  );
}

/** Điểm kéo ở giữa cạnh phải: đổi chiều rộng. */
function WidthPoint({ box }: { box: TextBox }) {
  const dragPoint = useDragPoint();
  return (
    <button
      type="button"
      aria-label="Kéo cạnh phải"
      className="nodrag nopan absolute top-1/2 right-0 size-3 translate-x-1/2 -translate-y-1/2 cursor-ew-resize touch-none rounded-sm border border-ink bg-focus"
      {...dragPoint((base, to) => resizeText(base, box.id, to.x - box.x))}
    />
  );
}

export function TextBoxNode({ data: { box } }: NodeProps<TextBoxFlowNode>) {
  const { data, editing, selected, typing, commit, setTyping } = useDiagram();
  const typingThis = editing && typing === box.id;
  const picked = editing && selected === box.id;
  const style = shapeTextStyle(box);
  return (
    <div
      data-textbox
      className={`relative rounded px-2 py-1 text-sm leading-tight break-words whitespace-pre-wrap text-ink ${editing ? `border border-dashed ${picked ? 'border-focus' : 'border-line'}` : 'border border-transparent'}`}
      style={{ width: box.w, background: box.bg ? tintOf(box.bg) : undefined } as CSSProperties}
    >
      {typingThis ? (
        <TextEdit
          label="Chữ trong textbox"
          value={box.text}
          multiline
          className="w-full !text-left"
          style={style}
          onDone={(text) => {
            if (text !== null && text !== box.text) commit(patchText(data, box.id, { text }));
            setTyping(null);
          }}
        />
      ) : box.text ? (
        <span style={style}>{box.text}</span>
      ) : (
        editing && <span className="text-secondary">{PLACEHOLDER}</span>
      )}
      {picked && !typingThis && <WidthPoint box={box} />}
      <Toolbar box={box} />
    </div>
  );
}
