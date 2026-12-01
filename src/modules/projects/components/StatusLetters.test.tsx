import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useMemo } from 'react';
import { beforeEach, describe, expect, it } from 'vitest';
import { buildTree } from '../domain/tree';
import { useData } from '../store/data';
import { StatusLetters } from './StatusLetters';
import { resetStore } from '../../../test/api';

const PARENT = 's1-p1-e1-t1';
const LEAF = `${PARENT}-u3`;
const LABELS = ['To Do', 'In Progress', 'Done', 'Cancelled', 'Hold'];

function Dots({ id }: { id: string }) {
  const items = useData((s) => s.items);
  const tree = useMemo(() => buildTree(items), [items]);
  return <StatusLetters node={tree.byId[id]} />;
}

const group = () => screen.getByRole('group', { name: 'Trạng thái' });
const dot = (name: string) => within(group()).getByRole('button', { name });
const statusOf = (id: string) => useData.getState().items[id].status;

/** Task có hai subtask Done, hai subtask To Do: đang tính là In Progress. */
beforeEach(() => {
  resetStore();
  [1, 2, 3, 4].forEach((u) => useData.getState().update(`${PARENT}-u${u}`, { status: u <= 2 ? 'done' : 'todo' }));
});

describe('StatusLetters', () => {
  it('năm nút theo thứ tự cố định, chỉ trạng thái hiện tại được đánh dấu', () => {
    render(<Dots id={LEAF} />);
    const buttons = within(group()).getAllByRole('button');
    expect(buttons.map((b) => b.getAttribute('aria-label'))).toEqual(LABELS);
    expect(buttons.map((b) => b.getAttribute('aria-pressed'))).toEqual(['true', 'false', 'false', 'false', 'false']);
  });

  it('dữ liệu lưu mã pending hiện là Hold', () => {
    useData.getState().update(LEAF, { status: 'pending' });
    render(<Dots id={LEAF} />);
    expect(dot('Hold')).toHaveAttribute('aria-pressed', 'true');
  });

  it('mỗi nút là một chữ; chỉ trạng thái hiện tại có nền, không gạch dưới', () => {
    render(<Dots id={LEAF} />);
    const buttons = within(group()).getAllByRole('button');
    expect(buttons.map((b) => b.textContent)).toEqual(['T', 'P', 'D', 'C', 'H']);
    expect(buttons.map((b) => b.classList.contains('bg-letter'))).toEqual([true, false, false, false, false]);
    expect(group().innerHTML).not.toContain('underline');
  });

  const HOVER = 'hover:bg-(--st-border)';

  it('trỏ vào chữ bấm được thì có nền đậm của trạng thái, chữ màu nền', () => {
    render(<Dots id={LEAF} />);
    expect(dot('Done')).toHaveClass(HOVER, 'hover:text-surface');
    // Trạng thái hiện tại giữ nền xám, không đổi khi trỏ.
    expect(dot('To Do')).not.toHaveClass(HOVER);
  });

  it('mục cha: chữ bị khóa không có nền khi trỏ vào', () => {
    render(<Dots id={PARENT} />);
    expect(dot('Done')).not.toHaveClass(HOVER);
    expect(dot('Cancelled')).toHaveClass(HOVER);
  });

  it('chữ chỉ thị không in đậm', () => {
    render(<Dots id={LEAF} />);
    expect(group().innerHTML).not.toContain('font-bold');
  });

  it('chữ bị khóa ở mục cha đậm như chữ bấm được', () => {
    render(<Dots id={PARENT} />);
    expect(group().innerHTML).not.toContain('opacity-');
  });

  it('mục cuối nhánh bấm là đổi ngay, không hỏi', async () => {
    render(<Dots id={LEAF} />);
    await userEvent.click(dot('Hold'));
    expect(statusOf(LEAF)).toBe('pending');
    expect(dot('Hold')).toHaveAttribute('aria-pressed', 'true');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('bấm dot đang chọn không ghi gì và giữ cơ hội hoàn tác', async () => {
    useData.getState().setSubtreeStatus('s2', 'cancelled');
    const { items, undo } = useData.getState();
    render(<Dots id={LEAF} />);
    await userEvent.click(dot('To Do'));
    expect(useData.getState().items).toBe(items);
    expect(useData.getState().undo).toBe(undo);
  });

  it('mục cha: ba chữ bị khóa, bấm không đổi gì', async () => {
    useData.getState().setSubtreeStatus('s2', 'cancelled');
    const { items, undo } = useData.getState();
    render(<Dots id={PARENT} />);
    expect(dot('In Progress')).toHaveAttribute('aria-pressed', 'true');
    for (const name of ['In Progress', 'Done', 'Hold']) {
      expect(dot(name)).toHaveAttribute('aria-disabled', 'true');
      await userEvent.click(dot(name));
    }
    expect(dot('To Do')).not.toHaveAttribute('aria-disabled');
    expect(useData.getState().items).toBe(items);
    expect(useData.getState().undo).toBe(undo);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('mục cha bấm Cancelled thì hỏi xác nhận rồi đổi cả nhánh', async () => {
    render(<Dots id={PARENT} />);
    await userEvent.click(dot('Cancelled'));
    expect(screen.getByRole('dialog', { name: 'Chuyển 5 mục sang Cancelled?' })).toBeInTheDocument();
    expect(statusOf(`${PARENT}-u1`)).toBe('done');
    await userEvent.click(screen.getByRole('button', { name: 'Chuyển' }));
    expect([1, 2, 3, 4].map((u) => statusOf(`${PARENT}-u${u}`))).toEqual(Array(4).fill('cancelled'));
    expect(useData.getState().undo).toMatchObject({ changed: 5 });
  });

  it('bàn phím: Tab tới dot thấy tên, Enter đổi trạng thái', async () => {
    render(<Dots id={LEAF} />);
    await userEvent.tab();
    expect(screen.getByRole('tooltip')).toHaveTextContent('To Do');
    await userEvent.tab();
    await userEvent.keyboard('{Enter}');
    expect(statusOf(LEAF)).toBe('in_progress');
  });

  it('dot bị khóa nói lý do trong tooltip', async () => {
    render(<Dots id={PARENT} />);
    await userEvent.hover(dot('Done'));
    expect(screen.getByRole('tooltip')).toHaveTextContent('Done (tính từ cấp con)');
  });
});
