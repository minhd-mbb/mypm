import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useMemo } from 'react';
import { MemoryRouter } from 'react-router';
import { beforeEach, describe, expect, it } from 'vitest';
import { resetStore, type FakeApi } from '../../../test/api';
import { formatDateTime } from '../../../shared/lib/dates';
import { buildTree } from '../domain/tree';
import { useCheckins } from '../store/checkins';
import { useData } from '../store/data';
import { DetailPanel } from './DetailPanel';

const LEAF = 's1-p1-e1-t3-u1';
const AT = '2026-12-30T02:15:00.000Z';
let api: FakeApi;

function Panel() {
  const items = useData((s) => s.items);
  const tree = useMemo(() => buildTree(items), [items]);
  return <DetailPanel tree={tree} />;
}
const show = () =>
  render(
    <MemoryRouter initialEntries={[`/projects/list?item=${LEAF}`]}>
      <Panel />
    </MemoryRouter>,
  );
const group = () => screen.getByRole('group', { name: 'Check-in' });

beforeEach(() => {
  api = resetStore();
  useCheckins.getState().clear();
});

describe('khung chi tiết: Check-in', () => {
  it('ghi lần gần nhất lấy từ lịch sử, có nút check-in', async () => {
    api.checkins.push({ id: 1, itemId: LEAF, at: AT, note: '' });
    show();
    expect(await within(group()).findByText(`Lần gần nhất ${formatDateTime(AT)}`)).toBeInTheDocument();
    expect(within(group()).getByRole('button', { name: /^Check-in / })).toBeInTheDocument();
  });

  it('chưa check-in lần nào thì nói vậy; check-in xong thì cập nhật', async () => {
    show();
    expect(await within(group()).findByText('Chưa check-in lần nào')).toBeInTheDocument();
    await userEvent.click(within(group()).getByRole('button', { name: /^Check-in / }));
    const popup = screen.getByRole('dialog', { name: /^Check-in/ });
    await userEvent.type(within(popup).getByRole('textbox'), 'Xong{Enter}');
    expect(await within(group()).findByText(/^Lần gần nhất /)).toBeInTheDocument();
  });
});

describe('khung chi tiết: Còn lại', () => {
  it('có hạn và chưa đóng thì ghi còn bao nhiêu ngày', async () => {
    useData.getState().update(LEAF, { status: 'todo' });
    useData.getState().setDates(LEAF, '2026-12-01', '2099-01-02');
    show();
    expect(await screen.findByText(/^Còn \d+ ngày$/)).toBeInTheDocument();
  });
});
