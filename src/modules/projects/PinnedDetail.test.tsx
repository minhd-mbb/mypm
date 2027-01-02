/** Khung chi tiết ghim bên phải: không khóa danh sách, và mọi đường đổi mục đều hỏi về chữ chưa lưu. */
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router';
import { beforeEach, describe, expect, it } from 'vitest';
import { resetStore, type FakeApi } from '../../test/api';
import { todayIso } from '../../shared/lib/dates';
import { setAreaWidth } from '../../test/area';
import { task } from '../../test/recurring';
import ProjectsModule from './ProjectsModule';
import { clearDrafts } from './store/drafts';
import { useRecurring } from './store/recurring';
import { useProjectsUi } from './store/ui';

const SPACE = 's1';
const PROJECT = 's1-p1';
let api: FakeApi;
let url = '';
const name = (id: string) => api.items[id].name;

function Probe() {
  const location = useLocation();
  url = location.pathname + location.search;
  return null;
}
const show = (path = `/projects/list?scope=${PROJECT}`) =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <Probe />
      <Routes>
        <Route path="projects/*" element={<ProjectsModule />} />
      </Routes>
    </MemoryRouter>,
  );

const main = () => within(screen.getByRole('main'));
const panel = () => screen.getByRole('complementary', { name: /^Chi tiết/ });
const tree = () => within(screen.getByRole('navigation', { name: 'Phạm vi dự án' }));
const question = () => screen.queryByRole('dialog', { name: 'Lưu thay đổi?' });
const row = (id: string) => main().getByRole('button', { name: name(id) });
/** Hai mục con đầu tiên của project đang xem. */
const epics = () => Object.keys(api.items).filter((id) => api.items[id].parentId === PROJECT);

beforeEach(() => {
  clearDrafts();
  api = resetStore();
  useProjectsUi.setState({ lock: null, sidebarOpen: {}, expanded: {}, focus: {}, lastScope: null, lastView: 'list' });
  setAreaWidth(1200);
});

const openFirst = async () => {
  const [first, second] = epics();
  await userEvent.click(row(first));
  return [first, second] as const;
};
const typeName = () => userEvent.type(within(panel()).getByRole('textbox', { name: 'Tên' }), ' sửa');

describe('chi tiết ghim bên phải', () => {
  it('danh sách vẫn bấm được: bấm dòng khác thì đổi nội dung', async () => {
    show();
    const [, second] = await openFirst();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    await userEvent.click(row(second));
    expect(panel()).toHaveAccessibleName(`Chi tiết ${name(second)}`);
  });

  it('đang gõ dở, bấm dòng khác thì hỏi; Ở lại giữ mục cũ, Bỏ sang mục mới', async () => {
    show();
    const [first, second] = await openFirst();
    await typeName();
    await userEvent.click(row(second));
    await userEvent.click(within(question()!).getByRole('button', { name: 'Ở lại' }));
    expect(url).toContain(`item=${first}`);
    await userEvent.click(row(second));
    await userEvent.click(within(question()!).getByRole('button', { name: 'Bỏ' }));
    expect(url).toContain(`item=${second}`);
  });

  it('đổi node trên cây thì hỏi', async () => {
    show();
    await openFirst();
    await typeName();
    await userEvent.click(tree().getByRole('button', { name: name(SPACE) }));
    expect(question()).toBeInTheDocument();
    expect(url).toContain(`scope=${PROJECT}`);
    await userEvent.click(within(question()!).getByRole('button', { name: 'Bỏ' }));
    expect(url).toContain(`scope=${SPACE}`);
  });

  it('đổi tab view thì hỏi', async () => {
    show();
    await openFirst();
    await typeName();
    const views = screen.getAllByRole('navigation', { name: 'Kiểu xem' })[0];
    await userEvent.click(within(views).getByRole('link', { name: 'Gantt' }));
    expect(question()).toBeInTheDocument();
    expect(url).toContain('/projects/list');
    await userEvent.click(within(question()!).getByRole('button', { name: 'Bỏ' }));
    expect(url).toContain('/projects/gantt');
  });

  it('không có chữ chưa lưu thì đi luôn', async () => {
    show();
    await openFirst();
    await userEvent.click(tree().getByRole('button', { name: name(SPACE) }));
    expect(question()).not.toBeInTheDocument();
    expect(url).toContain(`scope=${SPACE}`);
  });

  it('Esc trong khung đóng và trả focus về tên mục', async () => {
    show();
    const [first] = epics();
    row(first).focus();
    await userEvent.keyboard('{Enter}');
    await userEvent.keyboard('{Escape}');
    expect(screen.queryByRole('complementary', { name: /^Chi tiết/ })).not.toBeInTheDocument();
    expect(row(first)).toHaveFocus();
  });
});

describe('bảng Thêm mục ghim bên phải', () => {
  const adding = () => screen.getByRole('complementary', { name: /^Thêm/ });
  const start = async () => {
    const [first, second] = epics();
    await userEvent.click(main().getByRole('button', { name: `Thêm Task vào ${name(first)}` }));
    await userEvent.type(within(adding()).getByRole('textbox', { name: 'Tên' }), 'Việc dở');
    await userEvent.click(row(second));
    return [first, second] as const;
  };
  const created = () => api.created.some((item) => item.name === 'Việc dở');

  it('đang gõ dở, bấm dòng khác thì hỏi; Bỏ sang mục đó và không giữ chữ', async () => {
    show();
    const [, second] = await start();
    await userEvent.click(within(question()!).getByRole('button', { name: 'Bỏ' }));
    expect(url).toContain(`item=${second}`);
    expect(created()).toBe(false);
  });

  it('chọn Lưu thì tạo mục rồi mới sang', async () => {
    show();
    const [, second] = await start();
    await userEvent.click(within(question()!).getByRole('button', { name: 'Lưu' }));
    await waitFor(() => expect(url).toContain(`item=${second}`));
    expect(created()).toBe(true);
  });
});

describe('việc lặp lại đang sửa dở', () => {
  const recurring = () => screen.getByRole('complementary', { name: /công việc lặp lại$/ });
  const start = async () => {
    show('/projects/recurring');
    await userEvent.click(await screen.findByRole('button', { name: 'Thêm Công việc' }));
    await userEvent.type(within(recurring()).getByRole('textbox', { name: 'Tên' }), 'Dở dang');
  };

  it('đổi node trên cây thì hỏi', async () => {
    await start();
    await userEvent.click(tree().getByRole('button', { name: name(SPACE) }));
    expect(question()).toBeInTheDocument();
    expect(url).not.toContain('scope=');
    await userEvent.click(within(question()!).getByRole('button', { name: 'Bỏ' }));
    expect(url).toContain(`scope=${SPACE}`);
    expect(screen.queryByRole('complementary', { name: /công việc lặp lại$/ })).not.toBeInTheDocument();
  });

  it('bấm việc khác trên lịch thì hỏi trước khi thay nội dung', async () => {
    api.recurring = { 'n-viec1': task({ itemId: SPACE, start: todayIso() }) };
    await useRecurring.getState().retry();
    await start();
    await userEvent.click(screen.getByRole('radio', { name: 'Tuần' }));
    await userEvent.click((await main().findAllByRole('button', { name: /^Báo cáo tuần, / }))[0]);
    expect(question()).toBeInTheDocument();
    await userEvent.click(within(question()!).getByRole('button', { name: 'Ở lại' }));
    expect(within(recurring()).getByRole('textbox', { name: 'Tên' })).toHaveValue('Dở dang');
  });
});
