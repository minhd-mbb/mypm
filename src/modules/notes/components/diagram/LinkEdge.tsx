/** Đường nối giữa hai điểm nối, kèm nhãn và bảng nổi. */
import { BaseEdge, EdgeLabelRenderer, EdgeToolbar, type Edge, type EdgeProps } from '@xyflow/react';
import { patchLink, removeObject } from '../../domain/diagramOps';
import { inkOf } from './colors';
import { useDiagram } from './context';
import { linkPath } from './linkPath';
import { LinkActions } from './ObjectActions';
import { TextEdit } from './TextEdit';

export type LinkFlowEdge = Edge<Record<string, never>, 'link'>;

export function LinkEdge(props: EdgeProps<LinkFlowEdge>) {
  const { id, markerStart, markerEnd } = props;
  const { data, editing, selected, typing, commit, select, setTyping } = useDiagram();
  const link = data.links.find((l) => l.id === id);
  if (!link) return null;

  const [path, x, y] = linkPath(props);
  const typingHere = editing && typing === id;

  return (
    <>
      <BaseEdge path={path} markerStart={markerStart} markerEnd={markerEnd} style={{ stroke: inkOf(link.color), strokeWidth: 2 }} interactionWidth={16} />
      {(typingHere || link.label) && (
        <EdgeLabelRenderer>
          <div
            className="nodrag nopan absolute"
            style={{ transform: `translate(-50%, -50%) translate(${x}px, ${y}px)`, pointerEvents: editing ? 'all' : 'none' }}
            onClick={() => select(id)}
            onDoubleClick={() => setTyping(id)}
          >
            {typingHere ? (
              <TextEdit
                label="Nhãn đường nối"
                value={link.label}
                className="w-40"
                onDone={(label) => {
                  if (label !== null && label !== link.label) commit(patchLink(data, id, { label }));
                  setTyping(null);
                }}
              />
            ) : (
              <span className="block max-w-48 rounded bg-surface px-1 text-center text-xs break-words text-ink">
                {link.label}
              </span>
            )}
          </div>
        </EdgeLabelRenderer>
      )}
      {/* Bảng nằm phía trên điểm giữa để không che nhãn. */}
      <EdgeToolbar edgeId={id} x={x} y={y - 14} alignY="bottom" isVisible={editing && selected === id && !typingHere}>
        <LinkActions
          link={link}
          onPatch={(patch) => commit(patchLink(data, id, patch))}
          onRemove={() => {
            commit(removeObject(data, id));
            select(null);
          }}
        />
      </EdgeToolbar>
    </>
  );
}
