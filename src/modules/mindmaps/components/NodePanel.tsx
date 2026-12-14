/** Bảng thông tin một node: mọi ô áp dụng ngay, bản vẽ tự lưu sau. */
import { useId, useState } from 'react';
import { Button } from '../../../shared/ui/Button';
import { ColorSwatches } from '../../../shared/ui/ColorSwatches';
import { Drawer } from '../../../shared/ui/Drawer';
import { Trash2 } from '../../../shared/ui/icons';
import { MAX_NAME, MAX_NOTE, MIND_COLORS, type MindColor, type MindNode } from '../domain/doc';

const LABEL: Record<MindColor, string> = {
  red: 'Đỏ',
  orange: 'Cam',
  yellow: 'Vàng',
  green: 'Xanh lá',
  blue: 'Xanh dương',
  purple: 'Tím',
};
const FILL: Record<MindColor, string> = {
  red: 'bg-mind-red',
  orange: 'bg-mind-orange',
  yellow: 'bg-mind-yellow',
  green: 'bg-mind-green',
  blue: 'bg-mind-blue',
  purple: 'bg-mind-purple',
};
const OPTIONS = MIND_COLORS.map((id) => ({ id, label: LABEL[id], className: FILL[id] }));

interface Props {
  node: MindNode | undefined;
  onPatch: (patch: { name?: string; note?: string; color?: MindColor | null }) => void;
  onRemove: () => void;
  onClose: () => void;
}

export function NodePanel({ node, onPatch, onRemove, onClose }: Props) {
  return (
    <Drawer
      open={!!node}
      onClose={onClose}
      side="right"
      title="Thông tin node"
      footer={
        <>
          <Button variant="danger" onClick={onRemove}>
            Xóa
            <Trash2 className="size-4" aria-hidden />
          </Button>
          <Button onClick={onClose}>Đóng</Button>
        </>
      }
    >
      {node && <Fields key={node.id} node={node} onPatch={onPatch} />}
    </Drawer>
  );
}

function Fields({ node, onPatch }: { node: MindNode; onPatch: Props['onPatch'] }) {
  const [name, setName] = useState(node.name);
  const nameId = useId();
  const noteId = useId();
  return (
    <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto p-4">
      <div className="flex flex-col gap-1">
        <label htmlFor={nameId} className="text-sm font-medium">
          Tên
        </label>
        <input
          id={nameId}
          className="field max-md:text-base"
          value={name}
          maxLength={MAX_NAME}
          onChange={(e) => {
            setName(e.target.value);
            if (e.target.value.trim()) onPatch({ name: e.target.value });
          }}
          // Để trống thì giữ tên cũ.
          onBlur={() => !name.trim() && setName(node.name)}
        />
      </div>
      <div className="flex flex-col gap-1">
        <label htmlFor={noteId} className="text-sm font-medium">
          Ghi chú
        </label>
        <textarea
          id={noteId}
          className="field min-h-28 max-md:text-base"
          value={node.note ?? ''}
          maxLength={MAX_NOTE}
          onChange={(e) => onPatch({ note: e.target.value })}
        />
      </div>
      <ColorSwatches
        label="Màu"
        value={node.color ?? null}
        options={OPTIONS}
        onChange={(color) => onPatch({ color: color as MindColor | null })}
      />
    </div>
  );
}
