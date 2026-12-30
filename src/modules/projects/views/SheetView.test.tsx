import { MODULE_IDS } from '../../../shared/domain/modules';
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Link, MemoryRouter, Route, Routes } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { resetStore } from '../../../test/api';
import { useSession } from '../../../shared/auth/session';
import { recordNotices } from '../../../test/notices';
import { SheetDraftGuard } from '../components/SheetDraftGuard';
import { NO_FILTER } from '../domain/filter';
import { buildTree, subtreeIds } from '../domain/tree';
import ProjectsModule from '../ProjectsModule';
import { useData } from '../store/data';
import { useSheetDraft } from '../store/sheetDraft';
import { hasUnsaved } from '../store/lifecycle';
import { useProjectsUi } from '../store/ui';

const T1 = 's1-p1-e1-t1';
const [U1, U2] = [1, 2].map((n) => `${T1}-u${n}`);
const open = async (scope = T1) => {
  render(
    <MemoryRouter initialEntries={[`/projects/excel?scope=${scope}`]}>
      <Link to="/other">Module khác</Link>
      <Routes>
        <Route path="/projects/*" element={<ProjectsModule />} />
        <Route path="/other" element={<p>Trang khác</p>} />
      </Routes>
      <SheetDraftGuard />
    </MemoryRouter>,
  );
  await screen.findByRole('table');
};
const item = (id: string) => useData.getState().items[id];
const cell = <T extends HTMLElement = HTMLInputElement>(id: string, field: string) =>
  document.querySelector<T>(`[data-row="${id}"] [data-field="${field}"]`)!;
const rowIds = () => [...document.querySelectorAll('[data-row]')].map((r) => r.getAttribute('data-row'));
const rename = async (id: string, name: string) => {
  await userEvent.clear(cell(id, 'name'));
  await userEvent.type(cell(id, 'name'), name);
};

const shown = recordNotices();

beforeEach(() => {
  resetStore();
  // jsdom không có; bấm vào tay kéo đổi độ rộng cột sẽ gọi tới.
  HTMLElement.prototype.setPointerCapture = () => {};
  useSheetDraft.getState().clear();
  useProjectsUi.setState({ expanded: {}, focus: {}, filter: NO_FILTER, lock: null, sheetSort: null, sheetWidths: null });
});
afterEach(() => vi.useRealTimers());

describe('view Excel', () => {
  it('hiện node đang chọn và mọi cấp dưới; cột Cấp chỉ đọc; màu nền theo cấp', async () => {
    await open('s1-p1-e1');
    expect(rowIds()).toEqual(subtreeIds(buildTree(useData.getState().items), 's1-p1-e1'));
    const level = document.querySelector(`[data-row="${T1}"] [data-level]`)!;
    expect(level.textContent).toBe('Task');
    expect(level.querySelector('input, select, textarea')).toBeNull();
    const background = (id: string) => document.querySelector(`[data-row="${id}"]`)!.className;
    expect(new Set([background('s1-p1-e1'), background(T1), background(U1)]).size).toBe(3);
    expect(background(U1)).not.toContain('bg-');
  });

  it('sửa ô chỉ vào bản nháp, cha tính lại ngay; Save mới ghi', async () => {
    await open();
    const before = item(U1).name;
    await rename(U1, 'Tên mới');
    await userEvent.selectOptions(cell(U1, 'status'), 'done');
    expect(item(U1).name).toBe(before);
    expect(screen.getByText('2 ô chưa lưu')).toBeInTheDocument();
    expect(hasUnsaved()).toBe(true);
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));
    expect(item(U1)).toMatchObject({ name: 'Tên mới', status: 'done' });
    expect(hasUnsaved()).toBe(false);
    await vi.waitFor(() => expect(shown).toEqual(['Đã lưu bảng Excel']));
  });

  it('tự lưu sau 60 giây kể từ thay đổi đầu tiên; Bỏ thay đổi xóa nháp', async () => {
    await open();
    const before = item(U1).name;
    await rename(U1, 'Nháp');
    await userEvent.click(screen.getByRole('button', { name: 'Bỏ thay đổi' }));
    expect(cell(U1, 'name').value).toBe(before);

    vi.useFakeTimers({ shouldAdvanceTime: true });
    fireEvent.change(cell(U1, 'assignee'), { target: { value: 'An' } });
    await act(() => vi.advanceTimersByTimeAsync(59_000));
    expect(item(U1).assignee).not.toBe('An');
    await act(() => vi.advanceTimersByTimeAsync(2_000));
    expect(item(U1).assignee).toBe('An');
  });

  it('rời view khi còn nháp: Ở lại, Không lưu, Lưu', async () => {
    await open();
    const before = item(U1).name;
    const leave = async (answer: string) => {
      await userEvent.click(screen.getByText('Module khác'));
      await userEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: answer }));
    };
    await rename(U1, 'Nháp');
    await leave('Ở lại');
    expect(cell(U1, 'name').value).toBe('Nháp');
    await leave('Không lưu');
    expect(screen.getByText('Trang khác')).toBeInTheDocument();
    expect(item(U1).name).toBe(before);
    expect(hasUnsaved()).toBe(false);
  });

  it('chọn Lưu thì ghi và đi tiếp', async () => {
    await open();
    await rename(U1, 'Giữ lại');
    await userEvent.click(screen.getByText('Module khác'));
    await userEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Lưu' }));
    expect(item(U1).name).toBe('Giữ lại');
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('phím: Enter, mũi tên đổi dòng; Esc bỏ chữ đang gõ', async () => {
    await open();
    const before = item(U1).name;
    await userEvent.click(cell(U1, 'name'));
    await userEvent.keyboard('{Enter}');
    expect(document.activeElement).toBe(cell(U2, 'name'));
    await userEvent.keyboard('{ArrowUp}');
    expect(document.activeElement).toBe(cell(U1, 'name'));
    await userEvent.keyboard('{ArrowRight}');
    expect(document.activeElement).toBe(cell(U1, 'assignee'));
    await userEvent.keyboard('abc{Escape}');
    expect(cell(U1, 'name').value).toBe(before);
    expect(hasUnsaved()).toBe(false);
  });

  it('dán khối nhiều ô vào bản nháp', async () => {
    await open();
    await userEvent.click(cell(U1, 'name'));
    fireEvent.paste(cell(U1, 'name'), { clipboardData: { getData: () => 'Một\tAn\nHai\tBình\n' } });
    expect([cell(U1, 'name').value, cell(U2, 'name').value, cell(U2, 'assignee').value]).toEqual(['Một', 'Hai', 'Bình']);
    expect(item(U1).name).not.toBe('Một');
  });

  it('đang gõ ô ngày, ô số (chưa rời ô) thì Save đã bấm được; năm gõ dở không vào bản nháp', async () => {
    await open();
    const save = screen.getByRole('button', { name: 'Save' });
    fireEvent.change(cell(U1, 'start'), { target: { value: '0002-03-04' } });
    expect(save).toBeDisabled();
    fireEvent.change(cell(U1, 'start'), { target: { value: '2026-03-04' } });
    expect(save).toBeEnabled();
    await userEvent.click(save);
    expect(item(U1).start).toBe('2026-03-04');
    fireEvent.change(cell(U1, 'days'), { target: { value: '3' } });
    expect(save).toBeEnabled();
  });

  it('đổi trạng thái mục cha vẫn hỏi, nói rõ là vào bản nháp', async () => {
    await open();
    await userEvent.selectOptions(cell(T1, 'status'), 'cancelled');
    const dialog = screen.getByRole('dialog');
    expect(dialog).toHaveTextContent('Chỉ ghi khi bấm Save hoặc hết giờ tự lưu.');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Chuyển' }));
    expect(cell(U1, 'status').value).toBe('cancelled');
    expect(item(U1).status).not.toBe('cancelled');
  });

  it('toàn màn hình: bật bằng nút, giữ khi đổi node bằng đường dẫn, Esc thoát; đang gõ thì Esc chỉ bỏ chữ', async () => {
    await open();
    const full = () => document.querySelector('[data-fullscreen]')!.getAttribute('data-fullscreen');
    expect(full()).toBe('false');
    await userEvent.click(screen.getByRole('button', { name: 'Toàn màn hình' }));
    expect(full()).toBe('true');
    const epic = useData.getState().items['s1-p1-e1'].name;
    await userEvent.click(within(screen.getByRole('navigation', { name: 'Đường dẫn' })).getByRole('button', { name: epic }));
    expect(rowIds()[0]).toBe('s1-p1-e1');
    expect(full()).toBe('true');
    const before = item(U1).name;
    await userEvent.type(cell(U1, 'name'), 'x');
    await userEvent.keyboard('{Escape}');
    expect([cell(U1, 'name').value, full()]).toEqual([before, 'true']);
    await userEvent.keyboard('{Escape}');
    expect(full()).toBe('false');
  });

  it('sort như Danh sách: tăng, giảm, bỏ; đang sửa thì dòng không nhảy, bấm lại mới sắp', async () => {
    await open();
    const rank = rowIds();
    // Trên cây có Space cũng tên "Công việc".
    const byName = () => within(screen.getByRole('table')).getByRole('button', { name: 'Công việc' });
    const sorted = () =>
      [...rank.slice(1)].sort((a, b) => item(a!).name.localeCompare(item(b!).name, 'vi'));
    await userEvent.click(byName());
    expect(rowIds()).toEqual([T1, ...sorted()]);
    await userEvent.click(byName());
    expect(rowIds()).toEqual([T1, ...sorted().reverse()]);
    expect(useProjectsUi.getState().listSort).toBeNull();

    const shown = rowIds();
    await rename(U1, 'AAA');
    expect(rowIds()).toEqual(shown);
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));
    // Giảm dần nên "AAA" xuống cuối.
    expect(rowIds().at(-1)).toBe(U1);
    await userEvent.click(byName());
    expect(rowIds()).toEqual(rank);
  });

  it('cột theo phần trăm, đổi rộng bằng phím trên mép cột, bấm đúp về mặc định', async () => {
    await open();
    const width = (i: number) => parseFloat(document.querySelectorAll('col')[i].style.width);
    const before = width(2);
    const handle = screen.getByRole('separator', { name: 'Đổi rộng cột Công việc' });
    handle.focus();
    await userEvent.keyboard('{ArrowRight}');
    expect(width(2)).toBeCloseTo(before + 1);
    expect(useProjectsUi.getState().sheetWidths?.[2]).toBeCloseTo(before + 1);
    await userEvent.dblClick(handle);
    expect(width(2)).toBeCloseTo(before);
  });

  it('người chỉ xem không sửa được', async () => {
    useSession.setState({ user: { id: 'u1', username: 'x', role: 'viewer', modules: [...MODULE_IDS] } });
    await open();
    expect(cell(U1, 'name')).toBeDisabled();
    expect(cell(U1, 'status')).toBeDisabled();
  });
});
