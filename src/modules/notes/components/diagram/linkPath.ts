/** Đường nối giữa hai điểm nối: đường cong mềm, đi ra vuông góc với cạnh hình nên không chạy đè lên hình. */
import { getBezierPath, Position } from '@xyflow/react';
import { HANDLE } from './handle';

/** React Flow cho đầu đường ở mép ngoài của chấm; chấm có tâm nằm trên đường viền nên lùi vào nửa chấm. */
function onOutline(x: number, y: number, position: Position): [number, number] {
  const half = HANDLE / 2;
  if (position === Position.Left) return [x + half, y];
  if (position === Position.Right) return [x - half, y];
  return [x, position === Position.Top ? y + half : y - half];
}

interface Ends {
  sourceX: number;
  sourceY: number;
  sourcePosition: Position;
  targetX: number;
  targetY: number;
  targetPosition: Position;
}

/** `[đường, x nhãn, y nhãn]`; nhãn ở điểm giữa của đường cong. */
export function linkPath(props: Ends): [string, number, number] {
  const [sourceX, sourceY] = onOutline(props.sourceX, props.sourceY, props.sourcePosition);
  const [targetX, targetY] = onOutline(props.targetX, props.targetY, props.targetPosition);
  const [path, x, y] = getBezierPath({
    sourceX,
    sourceY,
    sourcePosition: props.sourcePosition,
    targetX,
    targetY,
    targetPosition: props.targetPosition,
  });
  return [path, x, y];
}
