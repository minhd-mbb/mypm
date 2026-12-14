import type { Edge, Node } from '@xyflow/react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { keepMeasured, MOTION_MS, planMotion } from './mindmapMotion';

/** Chậm dần về cuối. */
const ease = (t: number) => 1 - (1 - t) ** 3;

/**
 * Nút và đường nối đang vẽ. Mỗi lần `signature` đổi thì đi dần từ chỗ đang đứng tới bố cục mới,
 * kể cả khi máy bật giảm chuyển động (chủ dự án chốt 2026-12-12).
 */
export function useMindmapMotion<N extends Node>(layout: { nodes: N[]; edges: Edge[] }, signature: string) {
  const [view, setView] = useState(layout);
  const viewRef = useRef(view);
  viewRef.current = view;
  const layoutRef = useRef(layout);
  layoutRef.current = layout;

  useEffect(() => {
    const target = layoutRef.current;
    const show = (nodes: N[], edges: Edge[]) => setView((v) => ({ nodes: keepMeasured(nodes, v.nodes), edges }));
    const plan = planMotion(viewRef.current.nodes, target.nodes, viewRef.current.edges, target.edges);
    if (!plan.moved) {
      show(target.nodes, target.edges);
      return;
    }
    const edges = [...target.edges, ...plan.leaving];
    const start = performance.now();
    let frame = 0;
    const finish = () => {
      cancelAnimationFrame(frame);
      show(target.nodes, target.edges);
    };
    // Trình duyệt không vẽ khung hình (tab ẩn, cửa sổ bị che) thì vẫn phải tới bố cục cuối.
    const fallback = setTimeout(finish, MOTION_MS + 100);
    const step = () => {
      const t = Math.min(1, (performance.now() - start) / MOTION_MS);
      if (t === 1) {
        clearTimeout(fallback);
        finish();
        return;
      }
      const nodes = plan.at(ease(t));
      const opacity = new Map(nodes.map((n) => [n.id, Number(n.style?.opacity ?? 1)]));
      // Đường nối rõ, mờ theo node con của nó.
      show(nodes, edges.map((e) => ({ ...e, style: { ...e.style, opacity: opacity.get(e.target) } })));
      frame = requestAnimationFrame(step);
    };
    step();
    return () => {
      clearTimeout(fallback);
      cancelAnimationFrame(frame);
    };
  }, [signature]);

  const setNodes = useCallback(
    (change: N[] | ((current: N[]) => N[])) =>
      setView((v) => ({ ...v, nodes: typeof change === 'function' ? change(v.nodes) : change })),
    [],
  );
  return { nodes: view.nodes, edges: view.edges, setNodes };
}
