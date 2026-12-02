import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useMemo } from 'react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router';
import { beforeEach, describe, expect, it } from 'vitest';
import { resetStore } from '../../../test/api';
import { Sidebar } from '../components/Sidebar';
import { NO_FILTER } from '../domain/filter';
import { buildTree } from '../domain/tree';
import ProjectsModule from '../ProjectsModule';
import { useData } from './data';
import { useProjectsUi } from './ui';

const KEY = 'mypm-projects-ui';
const initial = {
  lastView: 'list' as const,
  lastScope: null,
  expanded: {},
  focus: {},
  sidebarOpen: {},
  order: {},
  filter: NO_FILTER,
};
const saved = () => JSON.parse(localStorage.getItem(KEY)!).state;
const load = async (state: unknown) => {
  localStorage.setItem(KEY, JSON.stringify({ state, version: 0 }));
  await useProjectsUi.persist.rehydrate();
  return useProjectsUi.getState();
};

beforeEach(() => {
  resetStore();
  useProjectsUi.setState(initial);
});

describe('nhớ trạng thái trên trình duyệt', () => {
  it('lưu view, phạm vi, đóng mở, nhóm làm nổi, thanh bên; không lưu bộ lọc', () => {
    const ui = useProjectsUi.getState();
    ui.setLastView('gantt');
    ui.setLastScope('s1-p1');
    ui.setExpanded({ 'list:s1-p1-e1': false });
    ui.setFocus('s1-p1', 's1-p1-e1');
    ui.setSidebarOpen('s1-p1', true);
    ui.toggleUrgentFilter();
    expect(saved()).toEqual({
      lastView: 'gantt',
      lastScope: 's1-p1',
      expanded: { 'list:s1-p1-e1': false },
      focus: { 's1-p1': 's1-p1-e1' },
      sidebarOpen: { 's1-p1': true },
      order: {},
    });
  });

  it('nạp lại được đúng những gì đã lưu', async () => {
    const state = {
      lastView: 'mindmap',
      lastScope: 's2',
      expanded: { 'gantt:s1': true, 'mindmap:s1-p1': false },
      focus: { '': 's1-p1-e1' },
      sidebarOpen: { s1: false },
    };
    expect(await load(state)).toMatchObject(state);
  });

  it('bỏ phần sai dạng, giữ phần đúng', async () => {
    const ui = await load({
      lastView: 'xyz',
      lastScope: '<script>',
      expanded: { 'list:s1': 'yes', 'other:s1': true, 'list:S 1': true, __proto__x: true, 'list:s2': false },
      focus: { s1: 5, 'bad key': 's1', s2: 's2-p1' },
      sidebarOpen: ['s1'],
    });
    expect(ui).toMatchObject({
      lastView: 'list',
      lastScope: null,
      expanded: { 'list:s2': false },
      focus: { s2: 's2-p1' },
      sidebarOpen: {},
    });
  });

  it.each([null, 'chuỗi', 12, []])('dữ liệu lưu là %j thì dùng mặc định', async (state) => {
    expect(await load(state)).toMatchObject({ lastScope: null, expanded: {}, focus: {} });
  });

  it('lưu và nạp lại thứ tự tự xếp', async () => {
    useProjectsUi.getState().setOrder('s1-p1', ['s1-p1-e2', 's1-p1-e1']);
    useProjectsUi.getState().setOrder('', ['s2', 's1']);
    expect(saved().order).toEqual({ 's1-p1': ['s1-p1-e2', 's1-p1-e1'], '': ['s2', 's1'] });
    const ui = await load(saved());
    expect(ui.order).toEqual({ 's1-p1': ['s1-p1-e2', 's1-p1-e1'], '': ['s2', 's1'] });
  });

  it('thứ tự lưu sai dạng thì bỏ phần sai, thiếu thì rỗng', async () => {
    const ui = await load({
      order: {
        's1-p1': ['s1-p1-e2', 5, 's1-p1-e1'],
        'bad key': ['s1'],
        s2: 'khong-phai-danh-sach',
        s1: ['s1-p1', 'Không hợp lệ'],
        'e-ok': ['a', 'b'],
      },
    });
    expect(ui.order).toEqual({ 'e-ok': ['a', 'b'] });
    expect((await load({ lastView: 'list' })).order).toEqual({});
    expect((await load({ order: [['s1']] })).order).toEqual({});
  });

  it('danh sách dài quá 1.000 mã thì bỏ', async () => {
    const long = Array.from({ length: 1001 }, (_, i) => `m${i}`);
    const ok = long.slice(0, 1000);
    expect((await load({ order: { s1: long, s2: ok } })).order).toEqual({ s2: ok });
  });

  it('đặt lại chỉ xóa các khóa được nêu', () => {
    const ui = useProjectsUi.getState();
    ui.setOrder('s1', ['s1-p1']);
    ui.setOrder('s1-p1', ['s1-p1-e1']);
    ui.setOrder('s2', ['s2-p1']);
    ui.resetOrder(['s1', 's1-p1', 'khong-co']);
    expect(useProjectsUi.getState().order).toEqual({ s2: ['s2-p1'] });
    expect(saved().order).toEqual({ s2: ['s2-p1'] });
  });

  it('bỏ chọn nhóm làm nổi thì xóa khỏi bộ nhớ', () => {
    useProjectsUi.getState().setFocus('s1', 's1-p1');
    useProjectsUi.getState().setFocus('s1', null);
    expect(saved().focus).toEqual({});
  });
});

describe('thanh bên', () => {
  function Bar() {
    const items = useData((s) => s.items);
    const tree = useMemo(() => buildTree(items), [items]);
    return <Sidebar tree={tree} onNavigate={() => {}} />;
  }
  const show = () =>
    render(
      <MemoryRouter initialEntries={['/projects/list']}>
        <Bar />
      </MemoryRouter>,
    );
  const entry = (id: string) => screen.queryByRole('button', { name: useData.getState().items[id].name });
  const arrowOf = (id: string) => entry(id)!.previousElementSibling as HTMLElement;

  it('mặc định mở đến Project', () => {
    show();
    expect(entry('s1')).not.toBeNull();
    expect(entry('s1-p1')).not.toBeNull();
    expect(entry('s1-p1-e1')).toBeNull();
  });

  it('mở một Project thì lần dựng sau vẫn mở', async () => {
    const first = show();
    await userEvent.click(arrowOf('s1-p1'));
    expect(entry('s1-p1-e1')).not.toBeNull();
    first.unmount();
    show();
    expect(entry('s1-p1-e1')).not.toBeNull();
  });
});

describe('vào lại ứng dụng', () => {
  function Where() {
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

  it('địa chỉ gốc mở đúng view và phạm vi đã nhớ', async () => {
    useProjectsUi.setState({ lastView: 'gantt', lastScope: 's1-p1' });
    open('/projects');
    await screen.findByRole('navigation', { name: 'Phạm vi' });
    expect(url()).toBe('/projects/gantt?scope=s1-p1');
  });

  it('phạm vi đã nhớ không còn tồn tại thì bỏ qua', async () => {
    useProjectsUi.setState({ lastScope: 's9-p9' });
    open('/projects');
    await screen.findByRole('navigation', { name: 'Phạm vi' });
    expect(url()).toBe('/projects/list');
  });

  it('địa chỉ có sẵn phạm vi được ưu tiên và được nhớ', async () => {
    useProjectsUi.setState({ lastScope: 's1-p1' });
    open('/projects/list?scope=s2');
    await screen.findByRole('navigation', { name: 'Phạm vi' });
    expect(url()).toBe('/projects/list?scope=s2');
    expect(useProjectsUi.getState().lastScope).toBe('s2');
  });
});
