/** Khung vẽ một bản vẽ. Mọi thay đổi hiện ngay, bản vẽ tự lưu sau 15 giây không sửa. */
import { useEffect, useState, useSyncExternalStore } from 'react';
import { floatMessage } from '../../../shared/lib/floatMessage';
import { newId } from '../../../shared/lib/id';
import { plainText } from '../../../shared/lib/text';
import { MindmapCanvas, ROOT_ID } from '../../../shared/mindmap/MindmapCanvas';
import { SearchBox } from '../../../shared/mindmap/SearchBox';
import { Button } from '../../../shared/ui/Button';
import { RefreshCw } from '../../../shared/ui/icons';
import { Toast } from '../../../shared/ui/Toast';
import { ToolbarButton } from '../../../shared/ui/ToolbarButton';
import { ToolbarTrack } from '../../../shared/ui/ToolbarTrack';
import { NodeCard, type NodeContent } from '../components/NodeCard';
import { NodePanel } from '../components/NodePanel';
import {
  addChild,
  childrenOf,
  MAX_NODES,
  moveNode,
  patchNode,
  removeBranch,
  removedBranch,
  reorderNodes,
  restoreBranch,
  subtreeOf,
  type MindNode,
  type Removed,
} from '../domain/doc';
import { saveStateOf, subscribeMaps, useMaps } from '../store/maps';
import { useOpenNodes } from '../store/open';
import type { MapDoc } from '../sync/api';

/** Nút "Mở đến": số cấp dưới gốc được hiện. */
const LEVELS = [1, 2, 3];
const HINT = 'Kéo một node thả lên node khác để đổi cha; thả vào khoảng giữa các node cùng cha để đổi thứ tự.';

export function MapView({ id, doc }: { id: string; doc: MapDoc }) {
  const { nodes } = doc;
  const closed = useOpenNodes((s) => s.closed);
  const setOpen = useOpenNodes((s) => s.set);
  const saveState = useSyncExternalStore(subscribeMaps, () => saveStateOf(id));
  const [selected, setSelected] = useState<string | null>(null);
  /** Node vừa tạo, đang mở sẵn ô tên. */
  const [editing, setEditing] = useState<string | null>(null);
  const [panel, setPanel] = useState<string | null>(null);
  const [removed, setRemoved] = useState<{ message: string; branch: Removed[] } | null>(null);
  const [focus, setFocus] = useState<{ id: string; seq: number } | null>(null);
  const [fitSeq, setFitSeq] = useState(0);
  // Rời bản vẽ thì lưu ngay phần đang chờ.
  useEffect(() => () => void useMaps.getState().flushAll(), []);

  const byId = new Map(nodes.map((node) => [node.id, node]));
  const kids = (nodeId: string) => childrenOf(nodes, nodeId === ROOT_ID ? null : nodeId);
  const isOpen = (nodeId: string) => !closed[`${id}:${nodeId}`];

  // Đọc bản mới nhất: node chỉ dựng lại khi nội dung đổi nên hàm cũ có thể còn được gọi.
  const current = () => useMaps.getState().docs[id];
  const change = (edit: (nodes: MindNode[]) => MindNode[]) =>
    useMaps.getState().edit(id, (before) => {
      const next = edit(before.nodes);
      return next === before.nodes ? before : { ...before, nodes: next };
    });

  /** Mở các cấp trên, đánh dấu chọn và đưa node vào giữa. */
  const reveal = (nodeId: string) => {
    const all = new Map(current().nodes.map((node) => [node.id, node]));
    const above: Record<string, boolean> = {};
    for (let p = all.get(nodeId)?.parentId; p; p = all.get(p)?.parentId) above[`${id}:${p}`] = true;
    setOpen(above);
    setSelected(nodeId);
    setFocus((f) => ({ id: nodeId, seq: (f?.seq ?? 0) + 1 }));
  };
  const add = (parentId: string) => {
    const nodeId = newId();
    const next = addChild(current().nodes, parentId === ROOT_ID ? null : parentId, nodeId);
    if (!next) {
      floatMessage.show({ content: `Bản vẽ đã đủ ${MAX_NODES} node.`, highlight: 'warning', timeout: 5 });
      return;
    }
    change(() => next);
    reveal(nodeId);
    setEditing(nodeId);
  };
  const toggle = (nodeId: string) => setOpen({ [`${id}:${nodeId}`]: !!useOpenNodes.getState().closed[`${id}:${nodeId}`] });

  /** Cấp của từng node: con của gốc là 1. */
  const depthOf = (node: MindNode): number => (node.parentId ? 1 + depthOf(byId.get(node.parentId)!) : 1);
  const parents = nodes.filter((node) => kids(node.id).length > 0);
  const visible = (node: MindNode): boolean => {
    const parent = node.parentId ? byId.get(node.parentId)! : null;
    return !parent || (isOpen(parent.id) && visible(parent));
  };
  const shown = parents.every((node) => isOpen(node.id)) ? 'all' : Math.max(1, ...nodes.filter(visible).map(depthOf));
  const openTo = (level: number | 'all') => {
    setOpen(Object.fromEntries(parents.map((node) => [`${id}:${node.id}`, level === 'all' || depthOf(node) < level])));
    setFitSeq((n) => n + 1);
  };

  const content = (nodeId: string): NodeContent => {
    const node = byId.get(nodeId);
    return {
      root: !node,
      name: node ? node.name : doc.name,
      hasNote: !!node?.note,
      color: node?.color,
      editing: editing === nodeId,
      onEdited: () => setEditing(null),
      onRename: (name) =>
        node
          ? change((all) => patchNode(all, nodeId, { name }))
          : useMaps.getState().edit(id, (before) => ({ ...before, name })),
      onToggle: () => toggle(nodeId),
      onAdd: () => add(nodeId),
      onSelect: () => setSelected(nodeId),
      onDetail: () => {
        setSelected(nodeId);
        setPanel(nodeId);
      },
    };
  };
  const contentKey = (nodeId: string) => {
    const node = byId.get(nodeId);
    return `${editing === nodeId}:${node ? JSON.stringify([node.name, !!node.note, node.color]) : doc.name}`;
  };

  const search = (query: string) => {
    const wanted = plainText(query.trim());
    return nodes
      .filter((node) => plainText(node.name).includes(wanted))
      .slice(0, 10)
      .map((node) => ({ id: node.id, name: node.name, detail: node.parentId ? byId.get(node.parentId)!.name : doc.name }));
  };

  const remove = () => {
    const node = panel ? byId.get(panel) : undefined;
    if (!node) return;
    const branch = removedBranch(nodes, node.id);
    const below = branch.length > 1 ? ` và ${branch.length - 1} node con` : '';
    change((all) => removeBranch(all, node.id));
    setPanel(null);
    setSelected(null);
    setRemoved({ message: `Đã xóa “${node.name}”${below}`, branch });
  };

  return (
    <>
      <MindmapCanvas<NodeContent>
        roots={[ROOT_ID]}
        childrenOf={kids}
        isOpen={(nodeId) => nodeId === ROOT_ID || isOpen(nodeId)}
        content={content}
        contentKey={contentKey}
        card={NodeCard}
        selected={selected}
        onNodeClick={(nodeId) => {
          setSelected(nodeId);
          if (kids(nodeId).length > 0) toggle(nodeId);
        }}
        focus={focus}
        fitSeq={fitSeq}
        draggable={() => true}
        subtreeOf={(nodeId) => subtreeOf(nodes, nodeId)}
        parentOf={(nodeId) => (nodeId === ROOT_ID ? null : (byId.get(nodeId)?.parentId ?? ROOT_ID))}
        allChildrenOf={kids}
        rootDroppable
        canDrop={(nodeId, targetId) =>
          targetId !== (byId.get(nodeId)?.parentId ?? ROOT_ID) && !subtreeOf(nodes, nodeId).includes(targetId)
        }
        onDrop={(nodeId, targetId) => {
          setOpen({ [`${id}:${targetId}`]: true });
          change((all) => moveNode(all, nodeId, targetId === ROOT_ID ? null : targetId) ?? all);
        }}
        canReorder={() => true}
        onReorder={(ids) => change((all) => reorderNodes(all, ids))}
        onLocate={selected && byId.has(selected) ? () => reveal(selected) : undefined}
        panelOpen={!!panel}
        toolbar={
          <>
            <div className="flex flex-wrap items-center gap-1">
              <span className="text-xs text-secondary">Mở đến:</span>
              <ToolbarTrack label="Mở đến">
                {LEVELS.map((level) => (
                  <ToolbarButton key={level} aria-pressed={shown === level} onClick={() => openTo(level)}>
                    {level}
                  </ToolbarButton>
                ))}
                <ToolbarButton aria-pressed={shown === 'all'} onClick={() => openTo('all')}>
                  Tất cả
                </ToolbarButton>
              </ToolbarTrack>
            </div>
            <SearchBox search={search} onPick={reveal} />
          </>
        }
        hint={HINT}
        area={(flow) => (
          <div className="flex min-h-0 flex-1 flex-col border-t border-line">
            {saveState === 'conflict' && (
              <div role="alert" className="flex shrink-0 flex-wrap items-center gap-2 border-b border-line px-3 py-2 text-sm">
                <span className="font-semibold text-danger">Bản vẽ đã được sửa hoặc xóa ở nơi khác.</span>
                <span className="text-secondary">Tải lại sẽ bỏ thay đổi chưa lưu ở đây.</span>
                <Button size="sm" onClick={() => void useMaps.getState().reload(id)}>
                  Tải lại
                  <RefreshCw className="size-4" aria-hidden />
                </Button>
              </div>
            )}
            <div className="min-h-0 flex-1">{flow}</div>
          </div>
        )}
      />
      <NodePanel
        node={panel ? byId.get(panel) : undefined}
        onPatch={(patch) => panel && change((all) => patchNode(all, panel, patch))}
        onRemove={remove}
        onClose={() => setPanel(null)}
      />
      <Toast
        open={!!removed}
        message={removed?.message ?? ''}
        action={{
          label: 'Hoàn tác',
          onClick: () => {
            if (removed) change((all) => restoreBranch(all, removed.branch));
            setRemoved(null);
          },
        }}
        onClose={() => setRemoved(null)}
      />
    </>
  );
}
