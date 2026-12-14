import { BranchToggle, DetailButton, nodeBorder, NodeTitle } from '../../../shared/mindmap/nodeParts';
import { formatShort } from '../../../shared/lib/dates';
import { MAX_NAME_LENGTH } from '../domain/changes';
import type { Computed } from '../domain/types';
import { NODE_H, NODE_W, type MindState } from '../../../shared/mindmap/MindmapCanvas';
import { useData } from '../store/data';
import { useRights } from '../store/rights';
import { AddButton } from './AddButton';
import { rowTone, StatusIcon, TypeBadge, UrgentFlag } from './common';

export type MindContent = {
  item: Computed | null;
  onToggle: () => void;
  /** Thêm nhanh cấp dưới. */
  onAdd: () => void;
  /** Node vừa tạo: mở sẵn ô sửa tên. */
  editing: boolean;
  onEdited: () => void;
  onSelect: () => void;
  /** Mở bảng chi tiết. */
  onDetail: () => void;
  /** Không khớp bộ lọc, hiện làm cấp cha. */
  context: boolean;
  /** Đang lọc: mục khớp hiện rõ. */
  highlight: boolean;
};

/** Tên mục trên node; người không được sửa chỉ đọc. */
function ItemTitle({ item, ...rest }: { item: Computed; className: string; autoEdit: boolean; onEdited: () => void; onSelect: () => void }) {
  const updateText = useData((s) => s.updateText);
  const { edit } = useRights(item.id);
  return (
    <NodeTitle
      {...rest}
      name={item.name}
      inputLabel="Tên mục"
      maxLength={MAX_NAME_LENGTH}
      readOnly={!edit}
      onRename={(name) => void updateText(item.id, { name }, { slow: true })}
    />
  );
}

/** Nội dung một node của Mindmap; `item` là `null` ở nút gốc MyPM. */
export function MindCard({ state, content }: { state: MindState; content: MindContent }) {
  const { open, selected, target, childCount } = state;
  const { item, onToggle, onAdd, editing, onEdited, onSelect, onDetail, context, highlight } = content;
  const tone = item && !context ? rowTone(item, highlight) : { row: '', name: context ? 'text-muted' : '' };
  const border = nodeBorder(target, selected);
  return (
    <div
      data-card={item?.id}
      data-selected={selected}
      className={`group relative flex flex-col justify-center gap-1 rounded-xl border bg-white px-3 dark:bg-slate-900 ${context ? 'border-dashed text-muted' : tone.row || 'shadow-sm'} ${border}`}
      style={{ width: NODE_W, height: NODE_H }}
    >
      {item ? (
        <>
          <div className="flex items-center gap-1.5">
            <StatusIcon status={item.status} />
            <ItemTitle item={item} className={tone.name} autoEdit={editing} onEdited={onEdited} onSelect={onSelect} />
            <UrgentFlag node={item} compact />
          </div>
          <div className="flex items-center gap-1.5 text-[11px] text-slate-500">
            <TypeBadge type={item.type} />
            <span className="tabular-nums">
              {item.start || item.end ? `${formatShort(item.start)} – ${formatShort(item.end)}` : 'Chưa đặt ngày'}
            </span>
          </div>
          <AddButton
            node={item}
            // Space thêm Project phải nhập key nên vẫn mở bảng thêm.
            onAdd={item.type === 'space' ? undefined : onAdd}
            className="nodrag nopan absolute -top-3 -right-3 z-10 bg-bar shadow-sm"
          />
          {childCount > 0 && <BranchToggle name={item.name} open={open} count={childCount} onToggle={onToggle} />}
          <DetailButton name={item.name} selected={selected} onDetail={onDetail} />
        </>
      ) : (
        <span className="text-center font-semibold">MyPM</span>
      )}
    </div>
  );
}
