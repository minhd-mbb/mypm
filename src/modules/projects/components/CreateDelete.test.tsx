import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes, useLocation, useNavigate } from 'react-router';
import { beforeEach, describe, expect, it } from 'vitest';
import { resetStore, type FakeApi } from '../../../test/api';
import { NO_FILTER } from '../domain/filter';
import ProjectsModule from '../ProjectsModule';
import { useData } from '../store/data';
import { useCreateDrafts } from '../store/drafts';
import { useProjectsUi } from '../store/ui';

const EPIC = 's1-p1-e1';
const TASK = `${EPIC}-t1`;
const LEAF = `${TASK}-u2`;

/** Nút Back của trình duyệt, cho test. */
let back: () => void | Promise<void> = () => {};

function Where() {
  const navigate = useNavigate();
  back = () => navigate(-1);
  const { pathname, search } = useLocation();
  return <output data-testid="url">{pathname + search}</output>;
}
const open = (url: string) =>
  render(
    <MemoryRouter initialEntries={[url]}>
      <Routes>
        <Route path="/projects/*" element={<ProjectsModule />} />
      </Routes>
      <Where />
    </MemoryRouter>,
  );
const url = () => screen.getByTestId('url').textContent;
const name = (id: string) => useData.getState().items[id].name;
const click = (el: HTMLElement) => userEvent.click(el);
const button = (label: string) => screen.getByRole('button', { name: label });
const field = (label: string) => within(screen.getByRole('dialog')).getByLabelText(label) as HTMLInputElement;
const panel = () => screen.queryByRole('dialog');

let api: FakeApi;
beforeEach(() => {
  api = resetStore();
  useCreateDrafts.setState({ drafts: {} });
  useProjectsUi.setState({ expanded: {}, focus: {}, sidebarOpen: {}, filter: NO_FILTER, lastScope: null });
});

describe('nút thêm', () => {
  it.each([
    ['list', EPIC, 'Task'],
    ['gantt', EPIC, 'Task'],
    // Mindmap cần trình duyệt thật (ResizeObserver, kích thước khung) nên kiểm ở trình duyệt.
  ])('view %s: mục %s có nút thêm %s', async (view, id, child) => {
    open(`/projects/${view}?scope=${id}`);
    expect(await screen.findByRole('button', { name: `Thêm ${child} vào ${name(id)}`, hidden: true })).toBeInTheDocument();
  });

  it('Lịch không có nút thêm', async () => {
    open(`/projects/recurring?scope=${EPIC}`);
    await screen.findByRole('navigation', { name: 'Phạm vi' });
    // Chỉ xét phần nội dung: thanh bên luôn có nút Thêm Space.
    expect(within(screen.getByRole('main')).queryByRole('button', { name: /^Thêm / })).not.toBeInTheDocument();
  });

  it('Subtask không có nút thêm', async () => {
    open(`/projects/list?scope=${TASK}`);
    await screen.findByRole('table');
    expect(within(screen.getByRole('main')).getAllByRole('button', { name: /^Thêm / })).toHaveLength(1);
  });

  it('bấm thì mở bảng thêm mới, không mở đóng nhánh', async () => {
    open(`/projects/list?scope=${EPIC}`);
    await screen.findByRole('table');
    const rows = screen.getAllByRole('row').length;
    await click(button(`Thêm Subtask vào ${name(TASK)}`));
    expect(url()).toBe(`/projects/list?scope=${EPIC}&new=${TASK}`);
    expect(panel()).toHaveAccessibleName(`Thêm Subtask vào ${name(TASK)}`);
    expect(screen.getAllByRole('row', { hidden: true })).toHaveLength(rows);
    expect(useProjectsUi.getState().expanded).toEqual({});
  });
});

describe('bảng thêm mới', () => {
  const start = async (parent = TASK) => {
    open(`/projects/list?scope=s1&new=${parent}`);
    await screen.findByRole('dialog');
  };

  it('hai ngày để trống, trạng thái To Do; chưa nhập tên thì chưa Save được', async () => {
    await start();
    expect([field('Bắt đầu').value, field('Kết thúc').value]).toEqual(['', '']);
    expect(field('Trạng thái').value).toBe('todo');
    expect(button('Urgent')).toHaveAttribute('aria-pressed', 'false');
    expect(button('Save')).toBeDisabled();
    expect(screen.queryByLabelText('Project key')).not.toBeInTheDocument();
  });

  it('Save tạo mục, đóng bảng, mở nhánh cha', async () => {
    await start();
    // Save nằm ở chân bảng, luôn thấy khi form dài; vẫn gửi đúng form này.
    expect(button('Save').closest('form')).toBeNull();
    expect((button('Save') as HTMLButtonElement).form).not.toBeNull();
    await userEvent.type(field('Tên'), '  Việc mới  ');
    await click(button('Save'));
    await waitFor(() => expect(panel()).not.toBeInTheDocument());
    expect(api.created[0]).toMatchObject({ parentId: TASK, name: 'Việc mới', status: 'todo', urgent: false });
    expect(api.created[0].id).toMatch(/^n-[0-9a-f]{24}$/);
    expect(url()).toBe('/projects/list?scope=s1');
    expect(useProjectsUi.getState().expanded[`list:${TASK}`]).toBe(true);
  });

  it('Project bắt nhập key, chữ thường tự thành chữ hoa', async () => {
    await start('s1');
    await userEvent.type(field('Tên'), 'Dự án mới');
    expect(button('Save')).toBeDisabled();
    await userEvent.type(field('Project key'), 'abc');
    expect(field('Project key').value).toBe('ABC');
    await click(button('Save'));
    await waitFor(() => expect(api.created).toHaveLength(1));
    expect(api.created[0].code).toBe('ABC');
  });

  it('Project key nhận chữ số, bỏ khoảng trắng và dấu, tối đa 12 ký tự', async () => {
    await start('s1');
    await userEvent.type(field('Tên'), 'Dự án mới');
    await userEvent.type(field('Project key'), 'ab1 c-2');
    expect(field('Project key').value).toBe('AB1C2');
    await userEvent.clear(field('Project key'));
    await userEvent.click(field('Project key'));
    await userEvent.paste('abc - def 2026 xyz');
    expect(field('Project key').value).toBe('ABCDEF2026XY');
    expect(screen.getByText('Từ 1 đến 12 ký tự A–Z hoặc 0–9, không đổi được sau khi tạo.')).toBeInTheDocument();
    await click(button('Save'));
    await waitFor(() => expect(api.created).toHaveLength(1));
    expect(api.created[0].code).toBe('ABCDEF2026XY');
  });

  it('key đang dùng bị báo ngay', async () => {
    await start('s1');
    await userEvent.type(field('Tên'), 'Dự án mới');
    await userEvent.type(field('Project key'), 'CONGKH');
    expect(screen.getByText('Key đã được dùng.')).toBeInTheDocument();
    expect(button('Save')).toBeDisabled();
  });

  it('API từ chối thì giữ bảng và chữ đã nhập', async () => {
    api.createError = 'Key đã được dùng.';
    await start();
    await userEvent.type(field('Tên'), 'Việc mới');
    await click(button('Save'));
    expect(await screen.findByRole('alert')).toHaveTextContent('Key đã được dùng.');
    expect(field('Tên').value).toBe('Việc mới');
  });

  it('đóng khi chưa nhập gì thì đóng luôn', async () => {
    await start();
    await click(button('Đóng'));
    await waitFor(() => expect(panel()).not.toBeInTheDocument());
  });

  it('đóng khi đã nhập thì hỏi; Bỏ thì không tạo', async () => {
    await start();
    await userEvent.type(field('Tên'), 'Việc mới');
    await click(button('Đóng'));
    expect(screen.getByText('Lưu thay đổi?')).toBeInTheDocument();
    await click(button('Bỏ'));
    await waitFor(() => expect(panel()).not.toBeInTheDocument());
    expect(api.created).toEqual([]);
  });

  it('địa chỉ new= trỏ vào Subtask bị bỏ', async () => {
    open(`/projects/list?scope=s1&new=${LEAF}`);
    await screen.findByRole('table');
    expect(panel()).not.toBeInTheDocument();
    expect(url()).toBe('/projects/list?scope=s1');
  });
});

describe('xóa trong bảng chi tiết', () => {
  const detail = async (id: string, scope = EPIC) => {
    open(`/projects/list?scope=${scope}&item=${id}`);
    await screen.findByRole('dialog');
  };

  it('Subtask: xóa ngay, đóng bảng, có Hoàn tác', async () => {
    await detail(LEAF);
    const title = name(LEAF);
    await click(button('Xóa'));
    await waitFor(() => expect(panel()).not.toBeInTheDocument());
    expect(useData.getState().items[LEAF]).toBeUndefined();
    expect(screen.getAllByText(`Đã xóa “${title}”.`, { exact: false }).length).toBeGreaterThan(0);
    await click(button('Hoàn tác'));
    expect(useData.getState().items[LEAF]).toBeDefined();
    expect(api.sent).toEqual([]);
  });

  it('Task: hỏi xác nhận, nêu số mục cấp dưới; Hủy thì giữ', async () => {
    await detail(TASK);
    await click(button('Xóa'));
    expect(screen.getByText('Task này và 4 mục cấp dưới sẽ bị xóa hẳn, không hoàn tác được.')).toBeInTheDocument();
    await click(button('Hủy'));
    expect(useData.getState().items[TASK]).toBeDefined();
  });

  it('Project: câu hỏi nói rõ việc lặp lại bị xóa theo', async () => {
    await detail('s1-p1');
    await click(button('Xóa'));
    expect(screen.getByRole('dialog', { name: /^Xóa “/ })).toHaveTextContent(
      'Việc lặp lại gán vào đây hoặc cấp dưới (của mọi người) cũng bị xóa.',
    );
  });

  it('Task: đồng ý thì xóa cả nhánh và gửi ngay, không hoàn tác', async () => {
    await detail(TASK);
    await click(button('Xóa'));
    await click(screen.getAllByRole('button', { name: 'Xóa' }).at(-1)!);
    await waitFor(() => expect(api.sent.flat()).toContainEqual({ op: 'delete', id: TASK }));
    expect(useData.getState().items[LEAF]).toBeUndefined();
    expect(screen.queryByRole('button', { name: 'Hoàn tác' })).not.toBeInTheDocument();
  });

  it('xóa phạm vi đang xem thì chuyển lên cấp trên', async () => {
    await detail(EPIC);
    await click(button('Xóa'));
    const confirm = screen.getAllByRole('button', { name: 'Xóa' }).at(-1)!;
    await click(confirm);
    await waitFor(() => expect(url()).toBe('/projects/list?scope=s1-p1'));
  });

  it('đi từ phạm vi khác rồi xóa phạm vi đang xem vẫn lên đúng cấp trên', async () => {
    open('/projects/list?scope=s1');
    await screen.findByRole('table');
    const title = name('s1-p1');
    // Chọn Project ở thanh bên, mở chi tiết của nó rồi xóa.
    await click(within(screen.getByRole('navigation', { name: 'Phạm vi dự án' })).getByRole('button', { name: title }));
    await click(within(screen.getByRole('table')).getByRole('button', { name: title }));
    await click(button('Xóa'));
    await click(screen.getAllByRole('button', { name: 'Xóa' }).at(-1)!);
    await waitFor(() => expect(panel()).not.toBeInTheDocument());
    await waitFor(() => expect(url()).toBe('/projects/list?scope=s1'));
  });

  it('quay lại địa chỉ của phạm vi đã xóa thì lên cấp trên còn lại', async () => {
    open('/projects/list?scope=s1-p1-e1');
    await screen.findByRole('table');
    const nav = () => within(screen.getByRole('navigation', { name: 'Phạm vi dự án' }));
    await click(nav().getByRole('button', { name: name('s2') }));
    // Xóa phạm vi đã xem trước đó trong lúc đang ở chỗ khác, rồi bấm Back.
    act(() => useData.getState().remove('s1-p1-e1'));
    await act(() => back());
    await waitFor(() => expect(url()).toBe('/projects/list?scope=s1-p1'));
  });

  it('Space cuối cùng không xóa được và nói lý do', async () => {
    useData.getState().remove('s2');
    await detail('s1', 's1');
    expect(button('Xóa')).toBeDisabled();
    expect(screen.getByText('Không xóa được Space cuối cùng.')).toBeInTheDocument();
  });
});
