/** Giao diện chỉ mở thao tác người dùng được làm. Server mới là chốt chặn (server/write/access.db.test.ts). */
import { MODULE_IDS } from '../../shared/domain/modules';
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Account } from '../../app/auth/Account';
import { useSession } from '../../shared/auth/session';
import { FAKE_USER, resetStore } from '../../test/api';
import { rightsOf, type Role } from './domain/access';
import { createSeed } from './domain/seed';
import type { Items } from './domain/types';
import { isItems } from './domain/validate';
import ProjectsModule from './ProjectsModule';
import { queue, useData } from './store/data';
import { useRecurring } from './store/recurring';

vi.mock('../../app/auth/reload', () => ({ reloadToLogin: vi.fn(), reloadPage: vi.fn() }));
const { reloadPage } = await import('../../app/auth/reload');

// jsdom chưa có hai API này, React Flow cần để dựng nút.
beforeEach(() => {
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
    },
  );
  vi.stubGlobal(
    'DOMMatrixReadOnly',
    class {
      m22 = 1;
    },
  );
});
afterEach(() => queue.clear());

const SPACE = 's1';
const PROJECT = 's1-p1';
const EPIC = 's1-p1-e1';

/** Người chỉ được gán một Project: Space chứa nó là khung. */
const framed = (): Items => {
  const seed = createSeed();
  const items = Object.fromEntries(
    Object.entries(seed).filter(([id]) => id === SPACE || id === PROJECT || id.startsWith(`${PROJECT}-`)),
  );
  items[SPACE] = { ...items[SPACE], frame: true, description: '', start: '2000-01-01', end: '2000-01-01' };
  return items;
};

function open(role: Role, path: string, items: Items = createSeed()) {
  const api = resetStore(items);
  useSession.setState({ user: { ...FAKE_USER, role } });
  render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/projects/*" element={<ProjectsModule />} />
      </Routes>
    </MemoryRouter>,
  );
  return api;
}
const row = (id: string) => within(document.querySelector<HTMLElement>(`[data-reorder-row="${id}"]`)!);
const rightsFor = (role: Role, items: Items, id: string) => rightsOf(role, items[id], items[items[id].parentId ?? '']);

describe('quyền trên từng mục', () => {
  const full = createSeed();
  const part = framed();
  const NONE = { edit: false, remove: false, add: false };

  it('Viewer không làm được gì', () => {
    for (const id of [SPACE, PROJECT, EPIC]) expect(rightsFor('viewer', full, id)).toEqual(NONE);
  });

  it('Space khung chỉ đọc với mọi người', () => {
    expect(rightsFor('admin', part, SPACE)).toEqual(NONE);
  });

  it('User: sửa Project, không xóa Project, không sửa Space, không thêm Project', () => {
    expect(rightsFor('user', full, SPACE)).toEqual(NONE);
    expect(rightsFor('user', full, PROJECT)).toEqual({ edit: true, remove: false, add: true });
    expect(rightsFor('user', full, EPIC)).toEqual({ edit: true, remove: true, add: true });
  });

  it('Admin xóa, chuyển Project chỉ khi được gán cả Space', () => {
    expect(rightsFor('admin', full, SPACE)).toEqual({ edit: false, remove: false, add: true });
    expect(rightsFor('admin', full, PROJECT).remove).toBe(true);
    expect(rightsFor('admin', part, PROJECT)).toEqual({ edit: true, remove: false, add: true });
  });

  it('dữ liệu có Space khung vẫn hợp lệ', () => {
    expect(isItems(part)).toBe(true);
  });
});

describe('Danh sách', () => {
  it('Viewer: ô bị khóa, không có nút thêm, không check-in', () => {
    open('viewer', `/projects/list?scope=${PROJECT}`);
    expect(row(EPIC).getByLabelText(/^Bắt đầu của/)).toBeDisabled();
    expect(screen.queryByRole('button', { name: /^Thêm / })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /^Check-in / })).not.toBeInTheDocument();
    expect(row(EPIC).getByRole('button', { name: 'Done' })).toHaveAttribute('aria-disabled', 'true');
  });

  it('được gán một Project: dòng Space khóa, trong Project thì làm được', () => {
    open('user', `/projects/list?scope=${SPACE}`, framed());
    expect(row(SPACE).getByLabelText(/^Bắt đầu của/)).toBeDisabled();
    expect(row(PROJECT).getByLabelText(/^Bắt đầu của/)).toBeEnabled();
    expect(screen.queryByRole('button', { name: /^Thêm Project/ })).not.toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: /^Thêm Epic/ }).length).toBeGreaterThan(0);
    expect(screen.queryByRole('button', { name: 'Thêm Space' })).not.toBeInTheDocument();
  });
});

describe('bảng chi tiết và bảng thêm', () => {
  it('Viewer: chỉ đọc, không Save, không Xóa', () => {
    open('viewer', `/projects/list?scope=${PROJECT}&item=${EPIC}`);
    const panel = within(screen.getByRole('dialog'));
    expect(panel.getByRole('textbox', { name: 'Tên' })).toBeDisabled();
    expect(panel.getByRole('button', { name: 'Urgent' })).toBeDisabled();
    expect(panel.queryByRole('button', { name: 'Save' })).not.toBeInTheDocument();
    expect(panel.queryByRole('button', { name: 'Xóa' })).not.toBeInTheDocument();
  });

  it('User mở Project: sửa được nhưng không xóa được', () => {
    open('user', `/projects/list?scope=${PROJECT}&item=${PROJECT}`);
    const panel = within(screen.getByRole('dialog'));
    expect(panel.getByRole('textbox', { name: 'Tên' })).toBeEnabled();
    expect(panel.getByRole('button', { name: 'Save' })).toBeInTheDocument();
    expect(panel.queryByRole('button', { name: 'Xóa' })).not.toBeInTheDocument();
  });

  it('gõ thẳng địa chỉ thêm mục không có quyền thì không mở bảng', () => {
    open('viewer', `/projects/list?scope=${PROJECT}&new=${PROJECT}`);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
});

describe('Gantt, Mindmap, Lịch', () => {
  it.each([
    ['superadmin', true],
    ['viewer', false],
  ] as const)('Gantt: %s kéo thanh, ngày đổi = %s', (role, changes) => {
    // jsdom chưa có bắt con trỏ.
    HTMLElement.prototype.setPointerCapture = () => {};
    open(role, `/projects/gantt?scope=${EPIC}`);
    const bar = document.querySelector<HTMLElement>(`[data-bar="${EPIC}-t3"]`)!;
    const before = useData.getState().items;
    for (const part of [bar, bar.querySelector<HTMLElement>('[data-handle="end"]')]) {
      if (!part) continue;
      fireEvent.pointerDown(part, { button: 0, clientX: 500, pointerType: 'mouse' });
      fireEvent.pointerMove(part, { clientX: 570 });
      fireEvent.pointerUp(part, { clientX: 570 });
    }
    expect(useData.getState().items !== before).toBe(changes);
  });

  it('Gantt: Viewer bấm vào thanh vẫn mở được chi tiết', () => {
    open('viewer', `/projects/gantt?scope=${EPIC}`);
    fireEvent.click(document.querySelector<HTMLElement>(`[data-bar="${EPIC}-t3"]`)!);
    expect(screen.getByRole('dialog')).toBeInTheDocument();
  });

  it('Mindmap: Viewer không sửa tên tại chỗ, không có nút thêm', async () => {
    open('viewer', `/projects/mindmap?scope=${PROJECT}`);
    await screen.findByText(createSeed()[PROJECT].name, { selector: '[data-card] *' });
    expect(screen.queryByRole('button', { name: /^Sửa tên / })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /^Thêm / })).not.toBeInTheDocument();
  });

  it('Lịch: Viewer không thêm được công việc lặp lại', async () => {
    useRecurring.setState({ tasks: {}, marks: {}, range: null, loadError: false });
    open('viewer', '/projects/recurring');
    await screen.findByRole('radio', { name: 'Tuần' });
    expect(screen.queryByRole('button', { name: 'Thêm Công việc' })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('radio', { name: 'Tuần' }));
    expect(screen.queryByRole('button', { name: 'Thêm Công việc' })).not.toBeInTheDocument();
  });
});

describe('chưa được gán gì', () => {
  it('màn hình trống, nhắc liên hệ quản trị', () => {
    open('viewer', '/projects/list', {});
    expect(screen.getByText('Chưa được gán Space hoặc Project')).toBeInTheDocument();
    expect(screen.getByText(/Liên hệ quản trị/)).toBeInTheDocument();
  });
});

describe('đổi người dùng trên cùng trang', () => {
  it('người khác đăng nhập sau khi hết phiên: bỏ thay đổi chưa gửi và tải lại trang', () => {
    resetStore();
    render(
      <MemoryRouter>
        <Account />
      </MemoryRouter>,
    );
    act(() => useData.getState().shift(EPIC, 3));
    expect(queue.changes()).not.toEqual([]);
    act(() => useSession.setState({ status: 'out', user: null }));
    act(() => useSession.setState({ status: 'in', user: { id: 'u9', username: 'nguoi-khac', role: 'viewer', modules: [...MODULE_IDS] } }));
    expect(queue.changes()).toEqual([]);
    expect(reloadPage).toHaveBeenCalled();
  });
});
