import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { act } from 'react';
import { beforeEach, describe, expect, it } from 'vitest';
import { MemoryRouter } from 'react-router';
import { useData } from '../store/data';
import { UndoToast } from './UndoToast';
import { resetStore } from '../../../test/api';

const EPIC = 's1-p1-e1';
const cancelEpic = () => act(() => useData.getState().setSubtreeStatus(EPIC, 'cancelled'));

beforeEach(() => resetStore());

describe('UndoToast', () => {
  it('không có gì để hoàn tác thì không hiện', () => {
    render(<UndoToast />, { wrapper: MemoryRouter });
    expect(screen.queryByRole('button', { name: 'Hoàn tác' })).not.toBeInTheDocument();
  });

  it('nêu số mục, bấm Hoàn tác thì trả dữ liệu và ẩn', async () => {
    const before = useData.getState().items;
    render(<UndoToast />, { wrapper: MemoryRouter });
    cancelEpic();
    const { changed } = useData.getState().undo!;
    expect(screen.getAllByText(`Đã chuyển ${changed} mục sang Cancelled.`).length).toBeGreaterThan(0);
    await userEvent.click(screen.getByRole('button', { name: 'Hoàn tác' }));
    expect(useData.getState().items).toEqual(before);
    expect(screen.queryByRole('button', { name: 'Hoàn tác' })).not.toBeInTheDocument();
  });

  it('rời module thì bỏ cơ hội hoàn tác', () => {
    const view = render(<UndoToast />, { wrapper: MemoryRouter });
    cancelEpic();
    view.unmount();
    expect(useData.getState().undo).toBeNull();
  });
});
