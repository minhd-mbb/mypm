/** Một hình trên vùng vẽ. */
import {
  Handle,
  NodeToolbar,
  Position,
  useConnection,
  useUpdateNodeInternals,
  type Node,
  type NodeProps,
} from "@xyflow/react";
import { useEffect, type CSSProperties } from "react";
import {
  anchorPoint,
  POINTS,
  type Point,
  type Shape,
} from "../../domain/diagram";
import {
  duplicateObject,
  formatShape,
  patchShape,
  removeObject,
  resizeShape,
  setShapeKind,
  stepFont,
} from "../../domain/diagramOps";
import { inkOf, tintOf } from "./colors";
import { useDiagram } from "./context";
import { HANDLE } from "./handle";
import { ShapeActions, TextFormatActions } from "./ObjectActions";
import { shapeTextStyle } from "./shapeText";
import { TextEdit } from "./TextEdit";
import { useDragPoint } from "./useDragPoint";

export type ShapeFlowNode = Node<{ shape: Shape }, "shape">;

function Outline({ kind, w, h }: Shape) {
  // Lùi 1px để nét 2px không bị cắt.
  if (kind === "square" || kind === "rectangle")
    return <rect x={1} y={1} width={w - 2} height={h - 2} rx={4} />;
  if (kind === "triangle")
    return <polygon points={`${w / 2},1 ${w - 1},${h - 1} 1,${h - 1}`} />;
  if (kind === "diamond")
    return (
      <polygon
        points={`${w / 2},1 ${w - 1},${h / 2} ${w / 2},${h - 1} 1,${h / 2}`}
      />
    );
  return <ellipse cx={w / 2} cy={h / 2} rx={w / 2 - 1} ry={h / 2 - 1} />;
}

const SIDE: Record<Point, Position> = {
  top: Position.Top,
  right: Position.Right,
  bottom: Position.Bottom,
  left: Position.Left,
};

/** Bốn điểm nối trên đường viền; hiện khi rê chuột, đang chọn hoặc đang kéo một đường nối. */
function Points({ shape, resizing }: { shape: Shape; resizing: boolean }) {
  const { editing, selected } = useDiagram();
  const connecting = useConnection((c) => c.inProgress);
  const shown = editing && !resizing && (connecting || selected === shape.id);
  return POINTS.map((point) => {
    const at = anchorPoint({ ...shape, x: 0, y: 0 }, point);
    return (
      <Handle
        key={point}
        id={point}
        type="source"
        position={SIDE[point]}
        // Đang đổi cỡ thì điểm nối nhường chỗ cho điểm kéo (vẫn giữ để đường nối còn chỗ bám).
        isConnectable={editing && !resizing}
        className={`!border !border-ink !bg-surface ${shown ? "" : "opacity-0"} ${editing && !resizing ? "group-hover:opacity-100" : "pointer-events-none"}`}
        style={{
          left: at.x,
          top: at.y,
          right: "auto",
          bottom: "auto",
          width: HANDLE,
          height: HANDLE,
          transform: "translate(-50%, -50%)",
        }}
      />
    );
  });
}

const SIDE_NAME: Record<Point, string> = {
  top: "trên",
  right: "phải",
  bottom: "dưới",
  left: "trái",
};
const CURSOR: Record<Point, string> = {
  top: "cursor-ns-resize",
  bottom: "cursor-ns-resize",
  left: "cursor-ew-resize",
  right: "cursor-ew-resize",
};

/** Bốn điểm kéo đổi cỡ, đặt đúng chỗ các điểm nối. */
function ResizePoints({ shape }: { shape: Shape }) {
  const dragPoint = useDragPoint();
  return POINTS.map((point) => {
    const at = anchorPoint({ ...shape, x: 0, y: 0 }, point);
    return (
      <button
        key={point}
        type="button"
        aria-label={`Kéo cạnh ${SIDE_NAME[point]}`}
        className={`nodrag nopan absolute size-3 -translate-x-1/2 -translate-y-1/2 touch-none rounded-sm border border-ink bg-focus ${CURSOR[point]}`}
        style={{ left: at.x, top: at.y }}
        {...dragPoint((base, to) => resizeShape(base, shape.id, point, to))}
      />
    );
  });
}

/** Bảng nổi phía trên hình đang chọn. */
function Toolbar({ shape }: { shape: Shape }) {
  const {
    data,
    editing,
    selected,
    resizing,
    typing,
    commit,
    select,
    setResizing,
  } = useDiagram();
  const copy = () => {
    const made = duplicateObject(data, shape.id);
    if (!made) return;
    commit(made.diagram);
    select(made.id);
  };
  return (
    <NodeToolbar
      isVisible={editing && selected === shape.id && typing !== shape.id}
      position={Position.Top}
      offset={12}
    >
      <div className="flex flex-col items-center gap-1">
        <ShapeActions
          shape={shape}
          resizing={resizing}
          onKind={(kind) => commit(setShapeKind(data, shape.id, kind))}
          onColor={(patch) => commit(patchShape(data, shape.id, patch))}
          onResize={() => setResizing(!resizing)}
          onDuplicate={copy}
          onRemove={() => {
            commit(removeObject(data, shape.id));
            select(null);
          }}
        />
        <TextFormatActions
          shape={shape}
          onFormat={(patch) => commit(formatShape(data, shape.id, patch))}
          onStep={(direction) => commit(stepFont(data, shape.id, direction))}
        />
      </div>
    </NodeToolbar>
  );
}

export function ShapeNode({ data: { shape } }: NodeProps<ShapeFlowNode>) {
  const { data, editing, selected, resizing, typing, commit, setTyping } =
    useDiagram();
  const resizingThis = editing && resizing && selected === shape.id;
  const typingThis = editing && typing === shape.id;
  // Đổi loại (tam giác lùi điểm trái, phải vào) không đổi cỡ khung, nên phải báo đo lại điểm nối.
  const remeasure = useUpdateNodeInternals();
  useEffect(
    () => remeasure(shape.id),
    [shape.id, shape.kind, shape.w, shape.h, remeasure],
  );
  return (
    <div
      data-kind={shape.kind}
      className="group relative"
      style={
        {
          width: shape.w,
          height: shape.h,
          "--ink": inkOf(shape.stroke),
          "--tint": tintOf(shape.fill),
        } as CSSProperties
      }
    >
      <svg
        width={shape.w}
        height={shape.h}
        className="block"
        style={{ stroke: "var(--ink)", fill: "var(--tint)", strokeWidth: 2 }}
      >
        <Outline {...shape} />
      </svg>
      <div
        className={`pointer-events-none absolute inset-0 flex items-center justify-center overflow-hidden px-2 text-center text-sm leading-tight break-words whitespace-pre-wrap text-ink ${shape.kind === "triangle" ? "pt-[20%]" : ""}`}
        style={shapeTextStyle(shape)}
      >
        {typingThis ? (
          <TextEdit
            label="Chữ trong hình"
            value={shape.text}
            multiline
            className="w-full"
            style={shapeTextStyle(shape)}
            onDone={(text) => {
              if (text !== null && text !== shape.text)
                commit(patchShape(data, shape.id, { text }));
              setTyping(null);
            }}
          />
        ) : (
          shape.text
        )}
      </div>
      <Points shape={shape} resizing={resizingThis} />
      {resizingThis && <ResizePoints shape={shape} />}
      <Toolbar shape={shape} />
    </div>
  );
}
