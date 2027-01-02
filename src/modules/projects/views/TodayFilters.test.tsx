/** Hàng bộ lọc của view Hôm nay: số trùng với Báo cáo, check-in xong thì rời danh sách. */
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { resetStore, type FakeApi } from '../../../test/api';
import { buildDue } from '../../reports/domain/due';
import { NO_FILTER } from '../domain/filter';
import { buildTree } from '../domain/tree';
import ProjectsModule from '../ProjectsModule';
import { useCheckins } from '../store/checkins';
import { useData } from '../store/data';
import { useProjectsUi } from '../store/ui';

const TODAY = '2026-12-14';
let api: FakeApi;
let url = '';

function Probe() {
  const location = useLocation();
  url = location.pathname + location.search;
  return null;
}
const open = (path = 'today') =>
  render(
    <MemoryRouter initialEntries={[`/projects/${path}`]}>
      <Probe />
      <Routes>
        <Route path="/projects/*" element={<ProjectsModule />} />
      </Routes>
    </MemoryRouter>,
  );
const filters = () => within(screen.getByRole('group', { name: 'Bộ lọc' }));
const filter = (label: string) => filters().getByRole('button', { name: new RegExp(`^${label} `) });
const rows = () => [...document.querySelectorAll('tr[data-item]')].map((row) => row.getAttribute('data-item'));
const due = () =>
  buildDue({
    tree: buildTree(useData.getState().items),
    today: TODAY,
    scopeId: null,
    checkedIds: new Set(api.checkins.map((row) => row.itemId)),
    canCheckIn: () => true,
  });

beforeEach(() => {
  api = resetStore();
  useCheckins.getState().clear();
  useProjectsUi.setState({ filter: NO_FILTER, expanded: {}, lock: null, focus: {}, folder: false });
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date('2026-12-14T09:00:00'));
});
afterEach(() => vi.useRealTimers());

describe('bộ lọc của Hôm nay', () => {
  it('đủ sáu bộ lọc theo thứ tự, mặc định Của tôi', () => {
    api.today = ['s2'];
    open();
    expect(filters().getAllByRole('button').map((b) => b.textContent!.replace(/\s.*\d.*$|\s[…?]$/, ''))).toHaveLength(6);
    expect(filter('Của tôi')).toHaveAttribute('aria-pressed', 'true');
    for (const label of ['Quá hạn', 'Đến hạn hôm nay', 'Hold', 'Lâu chưa check-in', 'Gấp']) {
      expect(filter(label)).toHaveAttribute('aria-pressed', 'false');
    }
  });

  it('số và danh sách của bốn bộ lọc theo hạn trùng với Báo cáo, không theo node đang chọn', async () => {
    open('today?scope=s2');
    const expected = due();
    await waitFor(() => expect(filter('Lâu chưa check-in')).toHaveAccessibleName(`Lâu chưa check-in ${expected.stale.length}`));
    expect(filter('Quá hạn')).toHaveAccessibleName(`Quá hạn ${expected.overdue.length}`);
    expect(filter('Đến hạn hôm nay')).toHaveAccessibleName(`Đến hạn hôm nay ${expected.today.length}`);
    expect(filter('Hold')).toHaveAccessibleName(`Hold ${expected.hold.length}`);
    expect(expected.overdue.length).toBeGreaterThan(0);
    await userEvent.click(filter('Quá hạn'));
    expect(url).toContain('tab=overdue');
    expect(rows()).toEqual(expected.overdue.map((row) => row.node.id));
    expect(screen.queryByRole('button', { name: /Đổi thứ tự/ })).not.toBeInTheDocument();
  });

  it('ở bộ lọc khác Của tôi, cột cuối bật tắt được Hôm nay', async () => {
    open('today?tab=overdue');
    const [first] = due().overdue;
    const toggle = await screen.findByRole('button', { name: `Hôm nay: ${first.node.name}` });
    expect(toggle).toHaveAttribute('aria-pressed', 'false');
    await userEvent.click(toggle);
    await waitFor(() => expect(api.today).toEqual([first.node.id]));
    expect(filter('Của tôi')).toHaveAccessibleName('Của tôi 1');
  });

  it('check-in xong thì việc rời Lâu chưa check-in và số giảm', async () => {
    open('today?tab=stale');
    await waitFor(() => expect(rows().length).toBeGreaterThan(0));
    const before = rows();
    const name = useData.getState().items[before[0]!].name;
    await userEvent.click(screen.getByRole('button', { name: `Check-in ${name}` }));
    await userEvent.type(screen.getByRole('textbox', { name: 'Ghi chú check-in' }), 'Xong{Enter}');
    await waitFor(() => expect(rows()).toEqual(before.slice(1)));
    expect(filter('Lâu chưa check-in')).toHaveAccessibleName(`Lâu chưa check-in ${before.length - 1}`);
  });

  it('chưa tải được check-in thì số ghi dấu hỏi, bộ lọc khác vẫn dùng được', async () => {
    api.failReads = true;
    open('today?tab=stale');
    await waitFor(() => expect(filter('Lâu chưa check-in')).toHaveAccessibleName('Lâu chưa check-in ?'));
    expect(screen.getByRole('button', { name: 'Thử lại' })).toBeInTheDocument();
    await userEvent.click(filter('Quá hạn'));
    expect(rows().length).toBeGreaterThan(0);
  });

  it('người chỉ xem không có nút Check-in, vẫn đánh dấu Hôm nay được', async () => {
    const { useSession } = await import('../../../shared/auth/session');
    useSession.setState((s) => ({ user: s.user && { ...s.user, role: 'viewer' } }));
    open('today?tab=overdue');
    const [first] = due().overdue;
    expect(await screen.findByRole('button', { name: `Hôm nay: ${first.node.name}` })).toBeEnabled();
    expect(screen.queryByRole('button', { name: /^Check-in / })).not.toBeInTheDocument();
  });
});
