import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { useMemo } from 'react';
import { MemoryRouter } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { buildTree } from '../domain/tree';
import { useData } from '../store/data';
import { DetailPanel } from './DetailPanel';
import { UndoToast } from './UndoToast';
import { resetStore } from '../../../test/api';

const EPIC = 's1-p1-e1';

function Screen() {
  const items = useData((s) => s.items);
  const tree = useMemo(() => buildTree(items), [items]);
  return (
    <>
      <DetailPanel tree={tree} />
      <UndoToast />
    </>
  );
}

const show = (search = `?item=${EPIC}`) =>
  render(
    <MemoryRouter initialEntries={[`/projects/list${search}`]}>
      <Screen />
    </MemoryRouter>,
  );
const cancelEpic = () => act(() => useData.getState().setSubtreeStatus(EPIC, 'cancelled'));
const undoButton = () => screen.queryByRole('button', { name: 'Hoàn tác' });
const wait = (ms: number) => act(() => vi.advanceTimersByTime(ms));

beforeEach(() => {
  resetStore();
  vi.useFakeTimers();
});
afterEach(() => vi.useRealTimers());

describe('hoàn tác trong bảng chi tiết', () => {
  it('dải hoàn tác nằm trong bảng và chỉ có một nút Hoàn tác', () => {
    show();
    cancelEpic();
    const dialog = screen.getByRole('dialog');
    expect(within(dialog).getByRole('status')).toHaveTextContent(/Đã chuyển \d+ mục sang Cancelled\./);
    expect(screen.getAllByRole('button', { name: 'Hoàn tác', hidden: true })).toHaveLength(1);
    expect(within(dialog).getByRole('button', { name: 'Hoàn tác' })).toBeInTheDocument();
  });

  it('bấm Hoàn tác thì trả dữ liệu, bảng vẫn mở', () => {
    const before = useData.getState().items;
    show();
    cancelEpic();
    fireEvent.click(undoButton()!);
    expect(useData.getState().items).toEqual(before);
    expect(undoButton()).not.toBeInTheDocument();
    expect(screen.getByRole('dialog')).toBeInTheDocument();
  });

  it.each(['Hoàn tác', 'Đóng thông báo'])('bấm %s xong focus vẫn nằm trong bảng', (name) => {
    show();
    cancelEpic();
    const button = screen.getByRole('button', { name });
    act(() => button.focus());
    fireEvent.click(button);
    expect(screen.getByRole('dialog')).toContainElement(document.activeElement as HTMLElement);
  });

  it('F8 đưa focus tới nút Hoàn tác', () => {
    show();
    cancelEpic();
    fireEvent.keyDown(document.activeElement!, { key: 'F8' });
    expect(undoButton()).toHaveFocus();
  });

  it('tự mất sau đúng 10 giây', () => {
    show();
    cancelEpic();
    wait(9999);
    expect(undoButton()).toBeInTheDocument();
    wait(1);
    expect(undoButton()).not.toBeInTheDocument();
    expect(useData.getState().undo).toBeNull();
  });

  it('dừng đếm khi đang trỏ vào, rời đi thì đếm phần còn lại', () => {
    show();
    cancelEpic();
    wait(6000);
    const bar = screen.getByRole('status');
    fireEvent.pointerEnter(bar);
    wait(30000);
    expect(undoButton()).toBeInTheDocument();
    fireEvent.pointerLeave(bar);
    wait(3999);
    expect(undoButton()).toBeInTheDocument();
    wait(1);
    expect(undoButton()).not.toBeInTheDocument();
  });

  it('đang focus thì không đếm, kể cả khi con trỏ đã rời đi', () => {
    show();
    cancelEpic();
    const bar = screen.getByRole('status');
    fireEvent.pointerEnter(bar);
    act(() => undoButton()!.focus());
    fireEvent.pointerLeave(bar);
    wait(30000);
    expect(undoButton()).toBeInTheDocument();
    act(() => screen.getByRole('button', { name: 'Đóng' }).focus());
    wait(10000);
    expect(undoButton()).not.toBeInTheDocument();
  });

  it('nút đóng thông báo bỏ cơ hội hoàn tác', () => {
    show();
    cancelEpic();
    fireEvent.click(screen.getByRole('button', { name: 'Đóng thông báo' }));
    expect(useData.getState().undo).toBeNull();
  });

  it('Esc đóng bảng, cơ hội hoàn tác chuyển ra Toast', () => {
    show();
    cancelEpic();
    fireEvent.keyDown(document.activeElement!, { key: 'Escape' });
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(useData.getState().undo).not.toBeNull();
    expect(undoButton()).toBeInTheDocument();
  });
});
