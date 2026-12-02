import { act, render, waitFor } from '@testing-library/react';
import { useMemo, type ReactElement } from 'react';
import { MemoryRouter } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { resetStore } from '../../../test/api';
import { NO_FILTER } from '../domain/filter';
import { orderTree } from '../domain/order';
import { buildTree } from '../domain/tree';
import { useData } from '../store/data';
import { useProjectsUi } from '../store/ui';
import MindmapView from './MindmapView';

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

const EPIC = 's1-p1-e1';
// Năm Task của Epic theo ngày bắt đầu.
const [K1, K5, K2, K3, K4] = [1, 5, 2, 3, 4].map((n) => `${EPIC}-t${n}`);

function View() {
  const items = useData((s) => s.items);
  const order = useProjectsUi((s) => s.order);
  const tree = useMemo(() => orderTree(buildTree(items), order), [items, order]);
  return <MindmapView tree={tree} />;
}

const nodeOf = (id: string) => flow.props!.nodes.find((n: { id: string }) => n.id === id);
/** Kéo `id` tới vị trí lệch (dx, dy) so với chỗ cũ rồi thả. */
const dragBy = (id: string, dx: number, dy: number) => {
  const node = nodeOf(id);
  act(() => flow.props!.onNodeDragStart({}, node, [node]));
  act(() => flow.props!.onNodeDragStop({}, { ...node, position: { x: node.position.x + dx, y: node.position.y + dy } }, []));
};

beforeEach(() => {
  resetStore();
  flow.props = null;
  useProjectsUi.setState({ expanded: {}, order: {}, filter: NO_FILTER });
  vi.stubGlobal('ResizeObserver', class { observe() {} unobserve() {} disconnect() {} });
  vi.stubGlobal('DOMMatrixReadOnly', class { m22 = 1; });
});
afterEach(() => vi.unstubAllGlobals());

describe('Mindmap: đổi thứ tự bằng cách thả node', () => {
  const show = () =>
    render(
      <MemoryRouter initialEntries={[`/projects/mindmap?scope=${EPIC}`]}>
        <View />
      </MemoryRouter>,
    );
  const stored = () => useProjectsUi.getState().order[EPIC];

  it('thả trong cột của mình, dưới tâm anh em kế bên: đổi chỗ và lưu', async () => {
    show();
    await waitFor(() => expect(nodeOf(K5)).toBeTruthy());
    const below = nodeOf(K5).position.y - nodeOf(K1).position.y + 10;
    dragBy(K1, 0, below);
    expect(stored()).toEqual([K5, K1, K2, K3, K4]);
  });

  it('thả lên trên mọi anh em thì ra đầu', async () => {
    show();
    await waitFor(() => expect(nodeOf(K4)).toBeTruthy());
    dragBy(K4, 0, -2000);
    expect(stored()).toEqual([K4, K1, K5, K2, K3]);
  });

  it('thả lệch ra ngoài cột (xa quá nửa bề rộng node) thì không đổi thứ tự', async () => {
    show();
    await waitFor(() => expect(nodeOf(K1)).toBeTruthy());
    dragBy(K1, 400, 120);
    expect(stored()).toBeUndefined();
  });

  it('thả đúng chỗ cũ thì không lưu gì', async () => {
    show();
    await waitFor(() => expect(nodeOf(K1)).toBeTruthy());
    dragBy(K1, 0, 3);
    expect(stored()).toBeUndefined();
  });
});
