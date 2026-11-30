import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useMemo } from 'react';
import { MemoryRouter } from 'react-router';
import { beforeEach, describe, expect, it } from 'vitest';
import { buildTree } from '../domain/tree';
import { useData } from '../store/data';
import { DetailPanel } from './DetailPanel';
import { resetStore } from '../../../test/api';

const TASK = 's1-p1-e1-t1';
const LEAF = `${TASK}-u1`;
const LOCKED = 'Không bật tắt được khi mục đã Done hoặc Cancelled';

function Panel() {
  const items = useData((s) => s.items);
  const tree = useMemo(() => buildTree(items), [items]);
  return <DetailPanel tree={tree} />;
}

const show = (id: string) =>
  render(
    <MemoryRouter initialEntries={[`/projects/list?item=${id}`]}>
      <Panel />
    </MemoryRouter>,
  );
const toggle = () => screen.getByRole('button', { name: 'Urgent' });

beforeEach(() => {
  resetStore();
  [1, 2, 3, 4].forEach((u) => useData.getState().update(`${TASK}-u${u}`, { status: u === 1 ? 'done' : 'todo' }));
});

describe('DetailPanel', () => {
  it('bật Urgent ở mục cha thì bật cả nhánh trừ mục đã Done, bấm lại thì tắt', async () => {
    show(TASK);
    expect(toggle()).toHaveAttribute('aria-pressed', 'false');
    await userEvent.click(toggle());
    expect(toggle()).toHaveAttribute('aria-pressed', 'true');
    expect([1, 2].map((u) => !!useData.getState().items[`${TASK}-u${u}`].urgent)).toEqual([false, true]);
    await userEvent.click(toggle());
    expect(useData.getState().items[`${TASK}-u2`].urgent).toBeUndefined();
  });

  it('mục Done thì khóa nút Urgent và nói lý do', () => {
    useData.getState().setUrgent(`${TASK}-u2`, true);
    useData.getState().update(`${TASK}-u2`, { status: 'done' });
    show(`${TASK}-u2`);
    expect(toggle()).toBeDisabled();
    expect(toggle()).toHaveAttribute('aria-pressed', 'false');
    expect(toggle()).toHaveAccessibleDescription(LOCKED);
  });

  it('mục còn mở thì không hiện lý do khóa', () => {
    show(`${TASK}-u2`);
    expect(toggle()).toBeEnabled();
    expect(screen.queryByText(LOCKED)).not.toBeInTheDocument();
  });

  it('danh sách mục con hiện Urgent bằng icon để tên không bị cắt', () => {
    useData.getState().setUrgent(`${TASK}-u2`, true);
    show(TASK);
    const child = screen.getByRole('button', { name: new RegExp(useData.getState().items[`${TASK}-u2`].name) });
    expect(within(child).getByRole('img', { name: 'Urgent' })).toBeInTheDocument();
    expect(within(child).queryByText('Urgent')).not.toBeInTheDocument();
  });

  it('hiện key của object, đổi tên không đổi key, không hiện ID', async () => {
    show(TASK);
    expect(screen.getByLabelText('Key')).toHaveTextContent('CONGVIEC-CONGKH-1-1');
    await userEvent.type(screen.getByLabelText('Tên'), ' mới');
    expect(screen.getByLabelText('Key')).toHaveTextContent('CONGVIEC-CONGKH-1-1');
    expect(screen.queryByText(/^ID/)).not.toBeInTheDocument();
    expect(screen.queryByLabelText(/^ID/)).not.toBeInTheDocument();
  });

  it.each([
    ['s1', 'CONGVIEC'],
    ['s1-p1', 'CONGVIEC-CONGKH'],
    [LEAF, 'CONGVIEC-CONGKH-1-1-1'],
  ])('key ở cấp %s là %s', (id, key) => {
    show(id);
    expect(screen.getByLabelText('Key').textContent).toBe(key);
  });

  it('mục cha ghi số mục cuối nhánh đã xong', () => {
    show(TASK);
    expect(screen.getByText(/1\/4 mục cuối nhánh đã xong/)).toBeInTheDocument();
  });

  it('mục cha không còn gì để tính tiến độ thì nói rõ', () => {
    useData.getState().setSubtreeStatus(TASK, 'cancelled');
    show(TASK);
    expect(screen.getByText(/Không có mục nào để tính tiến độ/)).toBeInTheDocument();
  });

  it('mục lá Cancelled vẫn hiện % nhưng không sửa được', () => {
    useData.getState().setSubtreeStatus(TASK, 'cancelled');
    show(LEAF);
    expect(screen.getByLabelText('% hoàn thành')).toBeDisabled();
    expect(screen.queryByText(/Không có mục nào để tính tiến độ/)).not.toBeInTheDocument();
  });
});
