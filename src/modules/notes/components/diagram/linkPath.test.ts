import { Position } from '@xyflow/react';
import { describe, expect, it } from 'vitest';
import { linkPath } from './linkPath';
import { HANDLE } from './handle';

const ends = (path: string) => {
  const numbers = path.match(/-?\d+(\.\d+)?/g)!.map(Number);
  return { start: [numbers[0], numbers[1]], end: [numbers.at(-2)!, numbers.at(-1)!] };
};

describe('linkPath', () => {
  it('đường cong bậc ba từ điểm nguồn tới điểm đích, đầu đường lùi vào nửa chấm điểm nối', () => {
    const [path] = linkPath({
      sourceX: 100, sourceY: 50, sourcePosition: Position.Right,
      targetX: 300, targetY: 150, targetPosition: Position.Left,
    });
    expect(path).toMatch(/^M\s*[-\d.]+[, ]+[-\d.]+\s*C/);
    const { start, end } = ends(path);
    expect(start).toEqual([100 - HANDLE / 2, 50]);
    expect(end).toEqual([300 + HANDLE / 2, 150]);
  });

  it.each([
    [Position.Left, [HANDLE / 2, 0]],
    [Position.Right, [-HANDLE / 2, 0]],
    [Position.Top, [0, HANDLE / 2]],
    [Position.Bottom, [0, -HANDLE / 2]],
  ])('lùi đầu đường vào trong hình khi điểm nối ở phía %s', (position, [dx, dy]) => {
    const [path] = linkPath({
      sourceX: 10, sourceY: 10, sourcePosition: position,
      targetX: 200, targetY: 200, targetPosition: Position.Left,
    });
    expect(ends(path).start).toEqual([10 + dx, 10 + dy]);
  });

  it('điểm nhãn nằm giữa hai đầu', () => {
    const [, x, y] = linkPath({
      sourceX: 0, sourceY: 0, sourcePosition: Position.Right,
      targetX: 200, targetY: 100, targetPosition: Position.Left,
    });
    expect(x).toBeGreaterThan(0);
    expect(x).toBeLessThan(200);
    expect(y).toBeGreaterThan(0);
    expect(y).toBeLessThan(100);
  });

  it('nối cùng một phía (đáy với đáy) và hai điểm trùng nhau vẫn ra số hữu hạn', () => {
    for (const [tx, ty] of [[0, 0], [150, 0], [0, 200]]) {
      const [path, x, y] = linkPath({
        sourceX: 0, sourceY: 0, sourcePosition: Position.Bottom,
        targetX: tx, targetY: ty, targetPosition: Position.Bottom,
      });
      expect(path).not.toMatch(/NaN|Infinity/);
      expect(Number.isFinite(x) && Number.isFinite(y)).toBe(true);
    }
  });
});
