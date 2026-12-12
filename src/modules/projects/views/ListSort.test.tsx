import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useMemo } from 'react';
import { MemoryRouter } from 'react-router';
import { beforeEach, describe, expect, it } from 'vitest';
import { resetStore } from '../../../test/api';
import { NO_FILTER } from '../domain/filter';
import { buildTree } from '../domain/tree';
import { useData } from '../store/data';
import { useProjectsUi } from '../store/ui';
import { ListView } from './ListView';

const T1 = 's1-p1-e1-t1';
// Bốn Subtask của T1 bắt đầu 04/10, 03/10, 10/10, 03/10 theo thứ tự tạo.
const [U1, U2, U3, U4] = [1, 2, 3, 4].map((n) => `${T1}-u${n}`);

function View() {
  const items = useData((s) => s.items);
  const tree = useMemo(() => buildTree(items), [items]);
  return <ListView tree={tree} />;
}
const show = () =>
  render(
    <MemoryRouter initialEntries={[`/projects/list?scope=${T1}`]}>
      <View />
    </MemoryRouter>,
  );
const rowIds = () => [...document.querySelectorAll('tr[data-reorder-row]')].map((tr) => tr.getAttribute('data-reorder-row'));
const head = () => screen.getByRole('button', { name: /^Bắt đầu$/ });
const handles = () => screen.queryAllByRole('button', { name: /^Đổi thứ tự / });

beforeEach(() => {
  resetStore();
  useProjectsUi.setState({ expanded: {}, focus: {}, filter: NO_FILTER, listSort: null });
});

describe('Danh sách: sort theo cột', () => {
  it('bấm tiêu đề: tăng, giảm, rồi về Rank; đang sort thì không kéo được; không đổi Rank', async () => {
    show();
    const before = useData.getState().items;
    await userEvent.click(head());
    expect(rowIds()).toEqual([T1, U2, U4, U1, U3]);
    expect(head().closest('th')).toHaveAttribute('aria-sort', 'ascending');
    expect(handles()).toEqual([]);
    await userEvent.click(head());
    expect(rowIds()).toEqual([T1, U3, U1, U2, U4]);
    expect(head().closest('th')).toHaveAttribute('aria-sort', 'descending');
    await userEvent.click(head());
    expect(rowIds()).toEqual([T1, U1, U2, U3, U4]);
    expect(head().closest('th')).not.toHaveAttribute('aria-sort');
    expect(handles().length).toBeGreaterThan(0);
    expect(useData.getState().items).toBe(before);
  });

  it('nhớ lựa chọn trên trình duyệt; dữ liệu lưu sai dạng thì bỏ', async () => {
    show();
    await userEvent.click(head());
    expect(JSON.parse(localStorage.getItem('mypm-projects-ui')!).state.listSort).toEqual({ key: 'start', dir: 'asc' });
    localStorage.setItem('mypm-projects-ui', JSON.stringify({ state: { listSort: { key: 'uid', dir: 'asc' } }, version: 0 }));
    await useProjectsUi.persist.rehydrate();
    expect(useProjectsUi.getState().listSort).toBeNull();
  });
});
