import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import { useFloatMessages } from '../../../shared/lib/floatMessage';
import { orderTree } from '../domain/order';
import { createSeed } from '../domain/seed';
import { buildTree } from '../domain/tree';
import { useProjectsUi } from '../store/ui';
import { ResetOrderButton } from './ResetOrderButton';

const tree = orderTree(buildTree(createSeed()), {});
const button = () => screen.getByRole('button', { name: 'Đặt lại thứ tự' });
const dialog = () => screen.queryByRole('dialog', { name: 'Đặt lại thứ tự?' });
const stored = () => Object.keys(useProjectsUi.getState().order).sort();

const SAMPLE = {
  's1-p1-e1-t1': ['s1-p1-e1-t1-u3'],
  's1-p1': ['s1-p1-e2'],
  s1: ['s1-p2'],
  s2: ['s2-p2'],
  '': ['s2', 's1'],
};

beforeEach(() => {
  useProjectsUi.setState({ order: SAMPLE });
});

describe('ResetOrderButton', () => {
  it('vô hiệu khi trong phạm vi chưa có thứ tự tự xếp nào', () => {
    useProjectsUi.setState({ order: { s2: ['s2-p2'] } });
    render(<ResetOrderButton tree={tree} scopeId="s1" />);
    expect(button()).toBeDisabled();
    expect(dialog()).toBeNull();
  });

  it('bấm thì hỏi, nêu số mục cha; Hủy giữ nguyên', async () => {
    render(<ResetOrderButton tree={tree} scopeId="s1" />);
    await userEvent.click(button());
    expect(within(dialog()!).getByText(/3 mục cha/)).toBeInTheDocument();
    await userEvent.click(within(dialog()!).getByRole('button', { name: 'Hủy' }));
    expect(dialog()).toBeNull();
    expect(stored()).toEqual(Object.keys(SAMPLE).sort());
    expect(useFloatMessages.getState().items).toEqual([]);
  });

  it('đồng ý thì chỉ xóa thứ tự trong phạm vi đang xem', async () => {
    render(<ResetOrderButton tree={tree} scopeId="s1" />);
    await userEvent.click(button());
    await userEvent.click(within(dialog()!).getByRole('button', { name: 'Đặt lại' }));
    // Phạm vi Space s1: s1, s1-p1, s1-p1-e1-t1 bị xóa; Space khác và danh sách Space giữ nguyên.
    expect(stored()).toEqual(['', 's2']);
    expect(dialog()).toBeNull();
    expect(useFloatMessages.getState().items).toMatchObject([
      { content: 'Đã đặt lại thứ tự', highlight: 'success', timeout: 5 },
    ]);
  });

  it('phạm vi một Task chỉ đụng thứ tự của chính nó và cấp dưới', async () => {
    render(<ResetOrderButton tree={tree} scopeId="s1-p1-e1-t1" />);
    await userEvent.click(button());
    expect(within(dialog()!).getByText(/1 mục cha/)).toBeInTheDocument();
    await userEvent.click(within(dialog()!).getByRole('button', { name: 'Đặt lại' }));
    expect(stored()).toEqual(['', 's1', 's1-p1', 's2']);
  });

  it('MyPM (không có phạm vi) xóa tất cả, kể cả danh sách Space và khóa của cha đã bị xóa', async () => {
    useProjectsUi.setState({ order: { ...SAMPLE, 'da-xoa': ['x'] } });
    render(<ResetOrderButton tree={tree} scopeId={null} />);
    await userEvent.click(button());
    expect(within(dialog()!).getByText(/5 mục cha/)).toBeInTheDocument();
    await userEvent.click(within(dialog()!).getByRole('button', { name: 'Đặt lại' }));
    expect(stored()).toEqual([]);
  });
});
