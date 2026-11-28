import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useMemo } from 'react';
import { beforeEach, describe, expect, it } from 'vitest';
import { buildTree } from '../domain/tree';
import { useData } from '../store/data';
import { StatusField } from './StatusField';
import { resetStore } from '../../../test/api';

const PARENT = 's1-p1-e1-t1';
const LEAF = `${PARENT}-u1`;

function Field({ id }: { id: string }) {
  const items = useData((s) => s.items);
  const tree = useMemo(() => buildTree(items), [items]);
  return <StatusField node={tree.byId[id]} />;
}

const select = () => screen.getByRole('combobox', { name: 'Trạng thái' });
const options = () => within(select()).getAllByRole<HTMLOptionElement>('option');
const statusOf = (id: string) => useData.getState().items[id].status;

/** Task có hai subtask Done, hai subtask To Do: đang tính là In Progress. */
beforeEach(() => {
  resetStore();
  [1, 2, 3, 4].forEach((u) => useData.getState().update(`${PARENT}-u${u}`, { status: u <= 2 ? 'done' : 'todo' }));
});

describe('StatusField', () => {
  it('mục cuối nhánh chọn được 5 trạng thái, đổi ngay không hỏi', async () => {
    render(<Field id={LEAF} />);
    expect(options().filter((o) => !o.disabled).map((o) => o.textContent)).toEqual([
      'To Do',
      'In Progress',
      'Done',
      'Cancelled',
      'Hold',
    ]);
    await userEvent.selectOptions(select(), 'pending');
    expect(statusOf(LEAF)).toBe('pending');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('mục cha chỉ chọn được To Do và Cancelled, vẫn hiện giá trị đang tính', () => {
    render(<Field id={PARENT} />);
    expect(select()).toHaveValue('in_progress');
    expect(options().filter((o) => !o.disabled).map((o) => o.textContent)).toEqual(['To Do', 'Cancelled']);
    expect(options().find((o) => o.textContent === 'In Progress')).toBeDisabled();
  });

  it('mục cha hỏi xác nhận, nêu số mục và số mục đã Done', async () => {
    render(<Field id={PARENT} />);
    await userEvent.selectOptions(select(), 'cancelled');
    const dialog = screen.getByRole('dialog', { name: 'Chuyển 5 mục sang Cancelled?' });
    expect(dialog).toHaveAccessibleDescription('Trong đó 2 mục đã Done. Có thể hoàn tác ngay sau đó.');
    expect(within(dialog).getByRole('button', { name: 'Hủy' })).toHaveFocus();
    expect(statusOf(LEAF)).toBe('done');
  });

  it('không có mục Done thì không nhắc', async () => {
    [1, 2].forEach((u) => useData.getState().update(`${PARENT}-u${u}`, { status: 'pending' }));
    render(<Field id={PARENT} />);
    await userEvent.selectOptions(select(), 'cancelled');
    expect(screen.getByRole('dialog')).toHaveAccessibleDescription('Có thể hoàn tác ngay sau đó.');
  });

  it('Hủy không đổi gì', async () => {
    render(<Field id={PARENT} />);
    const before = useData.getState().items;
    await userEvent.selectOptions(select(), 'cancelled');
    await userEvent.click(screen.getByRole('button', { name: 'Hủy' }));
    expect(useData.getState().items).toBe(before);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('Chuyển đổi cả nhánh và cho hoàn tác', async () => {
    render(<Field id={PARENT} />);
    await userEvent.selectOptions(select(), 'cancelled');
    await userEvent.click(screen.getByRole('button', { name: 'Chuyển' }));
    expect([1, 2, 3, 4].map((u) => statusOf(`${PARENT}-u${u}`))).toEqual(Array(4).fill('cancelled'));
    expect(useData.getState().undo).toMatchObject({ status: 'cancelled', changed: 5 });
    expect(select()).toHaveValue('cancelled');
  });
});
