import type { Node } from '@xyflow/react';
import { act, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { MOTION_MS } from './mindmapMotion';
import { useMindmapMotion } from './useMindmapMotion';

const node = (id: string, x: number): Node => ({ id, position: { x, y: 0 }, data: {} });
const edge = { id: 'a>b', source: 'a', target: 'b' };
const closed = { nodes: [node('a', 0)], edges: [] };
const open = { nodes: [node('a', 0), node('b', 300)], edges: [edge] };

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('useMindmapMotion', () => {
  // Tab ẩn hoặc cửa sổ bị che thì trình duyệt không vẽ khung hình nào.
  it('vẫn tới bố cục cuối khi không có khung hình', () => {
    vi.useFakeTimers();
    vi.stubGlobal('requestAnimationFrame', () => 1);
    vi.stubGlobal('cancelAnimationFrame', () => {});
    const { result, rerender } = renderHook(({ layout, key }) => useMindmapMotion(layout, key), {
      initialProps: { layout: open, key: 'open' },
    });
    rerender({ layout: closed, key: 'closed' });
    expect(result.current.nodes).toHaveLength(2);
    act(() => void vi.advanceTimersByTime(MOTION_MS + 100));
    expect(result.current.nodes.map((n) => n.id)).toEqual(['a']);
    expect(result.current.edges).toEqual([]);
  });
});
