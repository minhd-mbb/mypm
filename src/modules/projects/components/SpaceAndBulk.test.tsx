import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes, useLocation, useNavigate } from 'react-router';
import { beforeEach, describe, expect, it } from 'vitest';
import { resetStore, type FakeApi } from '../../../test/api';
import { todayIso } from '../../../shared/lib/dates';
import { useNotice } from '../../../shared/lib/notice';
import { NO_FILTER } from '../domain/filter';
import ProjectsModule from '../ProjectsModule';
import { useData } from '../store/data';
import { useCreateDrafts } from '../store/drafts';
import { useProjectsUi } from '../store/ui';

const PROJECT = 's1-p1';
const TASK = `${PROJECT}-e1-t1`;
let back: () => void | Promise<void> = () => {};

function Where() {
  const navigate = useNavigate();
  back = () => navigate(-1);
  const { pathname, search } = useLocation();
  return <output data-testid="url">{pathname + search}</output>;
}
const open = async (url: string) => {
  render(
    <MemoryRouter initialEntries={[url]}>
      <Routes>
        <Route path="/projects/*" element={<ProjectsModule />} />
      </Routes>
      <Where />
    </MemoryRouter>,
  );
  await screen.findAllByRole('button', { hidden: true });
};
const url = () => screen.getByTestId('url').textContent;
const click = (el: HTMLElement) => userEvent.click(el);
const button = (name: string) => screen.getByRole('button', { name });
const panel = () => screen.queryByRole('dialog');
const field = (label: string) => screen.getByLabelText(label) as HTMLInputElement;

let api: FakeApi;
beforeEach(() => {
  api = resetStore();
  useCreateDrafts.setState({ drafts: {} });
  useProjectsUi.setState({ expanded: {}, focus: {}, sidebarOpen: {}, filter: NO_FILTER, lastScope: null });
});

describe('thanh bên MyPM', () => {
  const sidebar = () => within(screen.getByRole('navigation', { name: 'Phạm vi dự án' }));

  it('mục gốc tên MyPM, chỉ mục này có nút +', async () => {
    await open('/projects/list?scope=s1');
    await click(sidebar().getByRole('button', { name: 'MyPM' }));
    expect(url()).toBe('/projects/list');
    expect(screen.queryByText('Tất cả')).not.toBeInTheDocument();
    expect(sidebar().getAllByRole('button', { name: /^Thêm/ }).map((b) => b.getAttribute('aria-label'))).toEqual([
      'Thêm Space',
    ]);
    expect(within(screen.getByRole('navigation', { name: 'Phạm vi' })).getByText('MyPM')).toBeInTheDocument();
  });

  it('nút + mở bảng thêm Space', async () => {
    await open('/projects/list?scope=s1');
    await click(button('Thêm Space'));
    expect(url()).toBe('/projects/list?scope=s1&new=root');
    expect(screen.getByRole('dialog', { name: 'Thêm Space' })).toBeInTheDocument();
    expect(field('Space key')).toBeInTheDocument();
    expect([field('Bắt đầu').value, field('Kết thúc').value]).toEqual([todayIso(), todayIso()]);
    expect(screen.queryByRole('radio')).not.toBeInTheDocument();
  });

  it('ô bắt buộc được đánh dấu', async () => {
    await open('/projects/list?new=root');
    for (const label of ['Space key', 'Tên']) {
      expect(field(label)).toHaveAttribute('aria-required', 'true');
      expect(screen.getByText(label)).toHaveClass('required');
    }
  });

  it('key đang dùng bị báo, chưa Save được', async () => {
    await open('/projects/list?new=root');
    await userEvent.type(field('Tên'), 'Không gian');
    await userEvent.type(field('Space key'), 'CANHAN');
    expect(screen.getByText('Key đã được dùng.')).toBeInTheDocument();
    expect(button('Save')).toBeDisabled();
  });

  it('Save tạo Space, chuyển sang Space đó; Back không mở lại bảng', async () => {
    await open('/projects/list?scope=s1');
    await click(button('Thêm Space'));
    await userEvent.type(field('Tên'), 'Không gian mới');
    await userEvent.type(field('Space key'), 'moi');
    await click(button('Save'));
    await waitFor(() => expect(panel()).not.toBeInTheDocument());
    expect(api.created[0]).toMatchObject({ parentId: null, code: 'MOI', name: 'Không gian mới' });
    const id = api.created[0].id;
    expect(url()).toBe(`/projects/list?scope=${id}`);
    await waitFor(async () => {
      await back();
      expect(url()).toBe('/projects/list?scope=s1');
    });
    expect(panel()).not.toBeInTheDocument();
  });
});

describe('công tắc Thêm 1, Thêm nhiều', () => {
  const toggle = () => screen.queryByRole('radio', { name: 'Thêm nhiều' });

  it.each([
    ['root', false],
    ['s1', false],
    [PROJECT, true],
    [`${PROJECT}-e1`, true],
    [TASK, true],
  ])('thêm dưới %s: có công tắc = %s', async (parent, shown) => {
    await open(`/projects/list?new=${parent}`);
    expect(toggle() !== null).toBe(shown);
  });

  it('mặc định Thêm 1', async () => {
    await open(`/projects/list?new=${PROJECT}`);
    expect(screen.getByRole('radio', { name: 'Thêm 1' })).toBeChecked();
    expect(field('Tên')).toBeInTheDocument();
  });
});

describe('thêm nhiều', () => {
  const list = () => screen.getByRole('textbox', { name: 'Danh sách' });
  const review = () => screen.getByRole('dialog', { name: 'Phân tích danh sách' });
  const rows = () => within(review()).getAllByRole('row').slice(1);
  const start = async (text = '') => {
    await open(`/projects/list?scope=s1&new=${PROJECT}`);
    await click(screen.getByRole('radio', { name: 'Thêm nhiều' }));
    if (text) {
      await click(list());
      await userEvent.paste(text);
    }
  };

  it('ô chữ bắt buộc, chưa có dòng thì chưa Save được', async () => {
    await start();
    expect(list()).toHaveAttribute('aria-required', 'true');
    expect(screen.queryByLabelText('Tên')).not.toBeInTheDocument();
    expect(button('Save')).toBeDisabled();
    await userEvent.type(list(), '  ');
    expect(button('Save')).toBeDisabled();
  });

  it('Save mở bảng phân tích, chưa gửi gì', async () => {
    await start('Epic A, 05/10, 3\n-Việc 1\n--Việc 2');
    await click(button('Save'));
    expect(rows()).toHaveLength(3);
    expect(rows()[0]).toHaveTextContent('Epic');
    expect(rows()[0]).toHaveTextContent('Epic A');
    expect(rows()[2]).toHaveTextContent('Subtask');
    expect(within(review()).getByRole('button', { name: 'Tạo 3 mục' })).toBeEnabled();
    expect(api.batches).toEqual([]);
  });

  it('dòng lỗi nêu lý do, khóa nút Tạo; Sửa lại giữ nguyên chữ', async () => {
    await start('A\n--B\nC, 31/02');
    await click(button('Save'));
    expect(rows()[1]).toHaveTextContent('cấp ngay trên');
    expect(rows()[2]).toHaveTextContent('Ngày không hợp lệ');
    expect(within(review()).getByRole('alert')).toHaveTextContent('2 dòng lỗi');
    expect(within(review()).getByRole('button', { name: /^Tạo/ })).toBeDisabled();
    await click(within(review()).getByRole('button', { name: 'Sửa lại' }));
    expect(list()).toHaveValue('A\n--B\nC, 31/02');
  });

  it('quá 50 dòng thì không tạo được', async () => {
    await start(Array.from({ length: 51 }, (_, i) => `Việc ${i}`).join('\n'));
    await click(button('Save'));
    expect(within(review()).getByRole('alert')).toHaveTextContent('tối đa 50');
    expect(within(review()).getByRole('button', { name: /^Tạo/ })).toBeDisabled();
  });

  it('mục có cấp dưới ghi chú ngày tính theo cấp dưới', async () => {
    await start('A, 05/10, 06/10\n-B, 10/10, 12/10');
    await click(button('Save'));
    expect(rows()[0]).toHaveTextContent('10/10/');
    expect(rows()[0]).toHaveTextContent('theo cấp dưới');
  });

  it('đồng ý thì tạo đúng gói, đóng bảng, mở các nhánh vừa tạo', async () => {
    await start('Epic A\n-Việc 1\nEpic B');
    await click(button('Save'));
    await click(button('Tạo 3 mục'));
    await waitFor(() => expect(panel()).not.toBeInTheDocument());
    const [batch] = api.batches;
    expect(batch.parentId).toBe(PROJECT);
    expect(batch.items.map((i) => [i.name, i.parent])).toEqual([
      ['Epic A', null],
      ['Việc 1', 0],
      ['Epic B', null],
    ]);
    expect(new Set(batch.items.map((i) => i.id)).size).toBe(3);
    expect(url()).toBe('/projects/list?scope=s1');
    const expanded = useProjectsUi.getState().expanded;
    expect([expanded[`list:${PROJECT}`], expanded[`list:${batch.items[0].id}`]]).toEqual([true, true]);
    expect(Object.values(useData.getState().items).filter((i) => i.name === 'Epic B')).toHaveLength(1);
    expect(useCreateDrafts.getState().drafts).toEqual({});
  });

  it('API từ chối thì báo trong hộp, giữ chữ', async () => {
    api.createError = 'Mã mục đã tồn tại.';
    await start('A');
    await click(button('Save'));
    await click(button('Tạo 1 mục'));
    expect(await within(review()).findByText('Mã mục đã tồn tại.')).toBeInTheDocument();
    await click(within(review()).getByRole('button', { name: 'Sửa lại' }));
    expect(list()).toHaveValue('A');
  });

  it('đóng khi đã gõ thì hỏi; chữ còn khi mở lại bằng Back', async () => {
    await start('A');
    await click(button('Đóng'));
    expect(screen.getByText('Lưu thay đổi?')).toBeInTheDocument();
    await click(button('Ở lại'));
    expect(list()).toHaveValue('A');
    expect(useCreateDrafts.getState().drafts[PROJECT].bulk).toBe('A');
  });
});

describe('báo kết quả khi thêm', () => {
  const notice = () => useNotice.getState().notice?.text ?? null;
  const gone = () => waitFor(() => expect(panel()).not.toBeInTheDocument());
  beforeEach(() => useNotice.setState({ notice: null }));

  it('thêm một mục', async () => {
    await open(`/projects/list?new=${TASK}`);
    await userEvent.type(field('Tên'), 'Việc mới');
    await click(button('Save'));
    await gone();
    expect(notice()).toBe('Đã thêm Subtask “Việc mới”');
  });

  it('thêm Space', async () => {
    await open('/projects/list?new=root');
    await userEvent.type(field('Tên'), 'Không gian');
    await userEvent.type(field('Space key'), 'MOI');
    await click(button('Save'));
    await gone();
    expect(notice()).toBe('Đã thêm Space “Không gian”');
  });

  it('thêm nhiều', async () => {
    await open(`/projects/list?new=${PROJECT}`);
    await click(screen.getByRole('radio', { name: 'Thêm nhiều' }));
    await userEvent.type(screen.getByRole('textbox', { name: 'Danh sách' }), 'A{Enter}-B');
    await click(button('Save'));
    await click(button('Tạo 2 mục'));
    await gone();
    expect(notice()).toBe('Đã thêm 2 mục');
  });

  it('lỗi thì không báo', async () => {
    api.createError = 'Key đã được dùng.';
    await open(`/projects/list?new=${TASK}`);
    await userEvent.type(field('Tên'), 'Việc mới');
    await click(button('Save'));
    expect(await screen.findByRole('alert')).toHaveTextContent('Key đã được dùng.');
    expect(notice()).toBeNull();
  });
});

describe('gửi lại và giữ danh sách', () => {
  const list = () => screen.getByRole('textbox', { name: 'Danh sách' });
  const startMany = async (text: string) => {
    await open(`/projects/list?scope=s1&new=${PROJECT}`);
    await click(screen.getByRole('radio', { name: 'Thêm nhiều' }));
    await userEvent.type(list(), text);
  };

  it('thử lại cùng danh sách dùng lại mã cũ; sửa danh sách thì cấp mã mới', async () => {
    api.createError = 'Lỗi giả';
    await startMany('A');
    await click(button('Save'));
    await click(button('Tạo 1 mục'));
    await screen.findByText('Lỗi giả');
    await click(button('Sửa lại'));
    await click(button('Save'));
    await click(button('Tạo 1 mục'));
    await waitFor(() => expect(api.attempts).toHaveLength(2));
    expect(api.attempts[1]).toEqual(api.attempts[0]);
    await screen.findByText('Lỗi giả');
    await click(button('Sửa lại'));
    await userEvent.type(list(), 'B');
    await click(button('Save'));
    await click(button('Tạo 1 mục'));
    await waitFor(() => expect(api.attempts).toHaveLength(3));
    expect(api.attempts[2]).not.toEqual(api.attempts[0]);
  });

  it('thêm một mục: thử lại dùng lại mã cũ', async () => {
    api.createError = 'Lỗi giả';
    await open(`/projects/list?new=${TASK}`);
    await userEvent.type(field('Tên'), 'Việc');
    await click(button('Save'));
    await screen.findByText('Lỗi giả');
    await click(button('Save'));
    await waitFor(() => expect(api.attempts).toHaveLength(2));
    expect(api.attempts[1]).toEqual(api.attempts[0]);
  });

  it('thêm một mục không xóa danh sách đang gõ dở', async () => {
    await startMany('A{Enter}-B');
    await click(screen.getByRole('radio', { name: 'Thêm 1' }));
    await userEvent.type(field('Tên'), 'Việc lẻ');
    await click(button('Save'));
    await waitFor(() => expect(panel()).not.toBeInTheDocument());
    expect(useCreateDrafts.getState().drafts[PROJECT]).toMatchObject({ bulk: 'A\n-B', name: '' });
  });
});
