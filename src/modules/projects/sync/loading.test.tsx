import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { resetStore } from '../../../test/api';
import ProjectsModule from '../ProjectsModule';
import { queue, useData } from '../store/data';
import { DbTarget } from './DbTarget';
import { SaveStatus } from './SaveStatus';

const LEAF = 's1-p1-e1-t3-u1';

describe('màn hình tải', () => {
  const show = () =>
    render(
      <MemoryRouter initialEntries={['/projects/list?scope=s1-p1-e1']}>
        <Routes>
          <Route path="/projects/*" element={<ProjectsModule />} />
        </Routes>
      </MemoryRouter>,
    );

  it('đang tải thì báo, tải xong mới hiện dữ liệu và giữ phạm vi trên URL', async () => {
    const api = resetStore();
    useData.setState({ items: {}, loadState: 'loading' });
    show();
    expect(screen.getByText('Đang tải…')).toBeInTheDocument();
    expect(await screen.findByRole('table')).toBeInTheDocument();
    expect(screen.getAllByRole('row')).toHaveLength(7);
    expect(api.reads).toBe(1);
  });

  it('API tắt thì hiện lỗi kèm nút Thử lại, thử lại được', async () => {
    const api = resetStore();
    api.failReads = true;
    useData.setState({ items: {}, loadState: 'loading' });
    show();
    expect(await screen.findByText('Không tải được dữ liệu')).toBeInTheDocument();
    expect(screen.queryByRole('table')).not.toBeInTheDocument();
    api.failReads = false;
    await userEvent.click(screen.getByRole('button', { name: 'Thử lại' }));
    expect(await screen.findByRole('table')).toBeInTheDocument();
  });
});

describe('SaveStatus', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => {
    queue.clear();
    vi.useRealTimers();
  });
  const wait = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms));

  it('đếm ngược, đang lưu rồi đã lưu', async () => {
    resetStore();
    render(<SaveStatus />);
    await wait(0);
    expect(screen.getByText('Đã lưu')).toBeInTheDocument();
    act(() => void useData.getState().update(LEAF, { status: 'pending' }));
    expect(screen.getByText('1 thay đổi chờ lưu (còn 5 giây)')).toBeInTheDocument();
    await wait(2000);
    expect(screen.getByText('1 thay đổi chờ lưu (còn 3 giây)')).toBeInTheDocument();
    await wait(3000);
    expect(screen.getByText('Đã lưu')).toBeInTheDocument();
  });

  it('lỗi thì hiện Chưa lưu được', async () => {
    const api = resetStore();
    api.failWrites = true;
    render(<SaveStatus />);
    act(() => void useData.getState().update(LEAF, { status: 'pending' }));
    await wait(5000);
    expect(screen.getByRole('alert')).toHaveTextContent('Chưa lưu được');
  });
});

describe('DbTarget', () => {
  it('chỉ hiện tên database', async () => {
    resetStore();
    const { container } = render(<DbTarget />);
    expect(await screen.findByText('DB: local')).toBeInTheDocument();
    expect(container.textContent).toBe('DB: local · ');
  });

  it('hỏi lại database đang dùng sau khi tải được', async () => {
    const api = resetStore();
    api.down = true;
    useData.setState({ items: {}, loadState: 'error' });
    render(<DbTarget />);
    await act(async () => {});
    expect(screen.queryByText(/^DB:/)).not.toBeInTheDocument();
    api.down = false;
    await act(() => useData.getState().load());
    expect(await screen.findByText('DB: local')).toBeInTheDocument();
  });
});

describe('SaveStatus khi chưa có dữ liệu', () => {
  it('không báo Đã lưu khi chưa tải được', () => {
    resetStore();
    useData.setState({ items: {}, loadState: 'error' });
    render(<SaveStatus />);
    expect(screen.queryByText('Đã lưu')).not.toBeInTheDocument();
  });
});
