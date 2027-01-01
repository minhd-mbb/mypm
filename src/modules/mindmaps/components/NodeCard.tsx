import { NODE_H, NODE_W, type MindState } from '../../../shared/mindmap/MindmapCanvas';
import { BranchToggle, DetailButton, nodeBorder, NodeTitle } from '../../../shared/mindmap/nodeParts';
import { ScrollText } from '../../../shared/ui/icons';
import { Tooltip } from '../../../shared/ui/Tooltip';
import { PlusButton } from '../../../shared/ui/PlusButton';
import { MAX_NAME, type MindColor } from '../domain/doc';

/** Lớp viết đầy đủ để Tailwind nhận ra. */
export const COLOR_BORDER: Record<MindColor, string> = {
  red: 'border-2 border-mind-red',
  orange: 'border-2 border-mind-orange',
  yellow: 'border-2 border-mind-yellow',
  green: 'border-2 border-mind-green',
  blue: 'border-2 border-mind-blue',
  purple: 'border-2 border-mind-purple',
};

export interface NodeContent {
  /** Node gốc là chính bản vẽ. */
  root: boolean;
  name: string;
  hasNote: boolean;
  color?: MindColor;
  editing: boolean;
  onEdited: () => void;
  onRename: (name: string) => void;
  onToggle: () => void;
  onAdd: () => void;
  onSelect: () => void;
  onDetail: () => void;
}

export function NodeCard({ state, content }: { state: MindState; content: NodeContent }) {
  const { open, selected, target, childCount } = state;
  const { root, name, hasNote, color, editing, onEdited, onRename, onToggle, onAdd, onSelect, onDetail } = content;
  return (
    <div
      data-card={state.id}
      data-selected={selected}
      className={`group relative flex items-center gap-1.5 rounded-xl border bg-surface pr-4 pl-3 shadow-sm ${nodeBorder(target, selected, color && COLOR_BORDER[color])}`}
      style={{ width: NODE_W, height: NODE_H }}
    >
      <NodeTitle
        name={name}
        inputLabel="Tên node"
        maxLength={MAX_NAME}
        className={root ? 'font-semibold' : ''}
        autoEdit={editing}
        onEdited={onEdited}
        onSelect={onSelect}
        onRename={onRename}
      />
      {hasNote && (
        <Tooltip content="Có ghi chú">
          <span role="img" aria-label="Có ghi chú" className="shrink-0 text-secondary">
            <ScrollText className="size-3.5" />
          </span>
        </Tooltip>
      )}
      <PlusButton tip="Thêm node" label={`Thêm node vào ${name}`} className="nodrag nopan absolute -top-3 -right-3 z-10 bg-bar shadow-sm" onClick={onAdd} />
      {!root && childCount > 0 && <BranchToggle name={name} open={open} count={childCount} onToggle={onToggle} />}
      {!root && <DetailButton name={name} selected={selected} onDetail={onDetail} />}
    </div>
  );
}
