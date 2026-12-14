import { act, render, screen } from '@testing-library/react';
import type { ReactElement } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MindmapCanvas, ROOT_ID, type MindmapCanvasProps, type MindState } from './MindmapCanvas';

/** Giữ lại props của React Flow để gọi thẳng các hàm kéo thả, vì jsdom không mô phỏng được kéo node. */
const flow = vi.hoisted(() => ({ props: null as null | Record<string, any> }));
vi.mock('@xyflow/react', async (original) => {
  const actual = await original<typeof import('@xyflow/react')>();
  const ReactFlow = (props: Record<string, any>) => {
    flow.props = props;
    const Real = actual.ReactFlow as unknown as (p: Record<string, any>) => ReactElement;
    return <Real {...props} />;
  };
  return { ...actual, ReactFlow };
});

const TREE: Record<string, string[]> = { r: ['a', 'b'], a: ['a1'], b: [], a1: [] };
const parentOf = (id: string) => Object.keys(TREE).find((key) => TREE[key].includes(id)) ?? null;

function Card({ content }: { state: MindState; content: string }) {
  return <span data-card={content}>{content}</span>;
}

const props = (over: Partial<MindmapCanvasProps<string>> = {}): MindmapCanvasProps<string> => ({
  roots: ['r'],
  childrenOf: (id) => TREE[id] ?? [],
  isOpen: () => true,
  content: (id) => id,
  contentKey: (id) => id,
  card: Card,
  selected: null,
  onNodeClick: () => {},
  focus: null,
  fitSeq: 0,
  draggable: (id) => id !== 'r',
  subtreeOf: (id) => [id, ...(TREE[id] ?? [])],
  parentOf,
  allChildrenOf: (id) => TREE[id] ?? [],
  canDrop: () => false,
  onDrop: () => {},
  canReorder: () => true,
  onReorder: () => {},
  panelOpen: false,
  ...over,
});

const ids = () => flow.props!.nodes.map((n: { id: string }) => n.id).sort();
const nodeOf = (id: string) => flow.props!.nodes.find((n: { id: string }) => n.id === id);
const dragTo = (id: string, position: { x: number; y: number }) => {
  const node = nodeOf(id);
  act(() => flow.props!.onNodeDragStart({}, node, [node]));
  act(() => flow.props!.onNodeDragStop({}, { ...node, position }, []));
};

beforeEach(() => {
  flow.props = null;
  vi.stubGlobal('ResizeObserver', class { observe() {} unobserve() {} disconnect() {} });
  vi.stubGlobal('DOMMatrixReadOnly', class { m22 = 1; });
});
afterEach(() => vi.unstubAllGlobals());

describe('MindmapCanvas', () => {
  it('vẽ đủ node đang mở; nhánh đóng thì không vẽ con', () => {
    const { unmount } = render(<MindmapCanvas {...props()} />);
    expect(ids()).toEqual(['a', 'a1', 'b', 'r']);
    expect(screen.getByText('a1')).toBeInTheDocument();
    unmount();
    render(<MindmapCanvas {...props({ isOpen: (id) => id !== 'a' })} />);
    expect(ids()).toEqual(['a', 'b', 'r']);
  });

  it('nhiều gốc thì dựng gốc ảo', () => {
    render(<MindmapCanvas {...props({ roots: ['a', 'b'] })} />);
    expect(ids()).toEqual([ROOT_ID, 'a', 'a1', 'b'].sort());
  });

  it('thả lên node nhận được thì gọi onDrop', () => {
    const onDrop = vi.fn();
    render(<MindmapCanvas {...props({ canDrop: (_, target) => target === 'a', onDrop })} />);
    dragTo('b', { ...nodeOf('a').position });
    expect(onDrop).toHaveBeenCalledWith('b', 'a');
  });

  it('gốc chỉ nhận thả khi `rootDroppable`', () => {
    const onDrop = vi.fn();
    const at = (rootDroppable: boolean) => {
      const { unmount } = render(
        <MindmapCanvas {...props({ roots: ['a', 'b'], rootDroppable, canDrop: (_, t) => t === ROOT_ID, onDrop })} />,
      );
      dragTo('a1', { ...nodeOf(ROOT_ID).position });
      unmount();
    };
    at(false);
    expect(onDrop).not.toHaveBeenCalled();
    at(true);
    expect(onDrop).toHaveBeenCalledWith('a1', ROOT_ID);
  });

  it('thả giữa các node cùng cha thì gọi onReorder theo vị trí dọc', () => {
    const onReorder = vi.fn();
    render(<MindmapCanvas {...props({ onReorder })} />);
    dragTo('b', { x: nodeOf('b').position.x, y: nodeOf('a').position.y - 100 });
    expect(onReorder).toHaveBeenCalledWith(['b', 'a']);
  });
});
