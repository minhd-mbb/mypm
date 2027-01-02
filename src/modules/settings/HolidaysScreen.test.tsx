/** Màn hình Ngày lễ: thêm theo khoảng, xem theo năm, xóa có hỏi. */
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router';
import { beforeEach, describe, expect, it } from 'vitest';
import { useSession } from '../../shared/auth/session';
import { useFloatMessages } from '../../shared/lib/floatMessage';
import { FAKE_USER, resetStore, type FakeApi } from '../../test/api';
import SettingsModule from './SettingsModule';

let api: FakeApi;
const year = new Date().getFullYear();

beforeEach(() => {
  api = resetStore();
  api.holidays = [
    { date: `${year}-09-02`, name: 'Quốc khánh' },
    { date: `${year + 1}-01-01`, name: 'Tết Dương lịch' },
  ];
});

const open = () =>
  render(
    <MemoryRouter initialEntries={['/settings/holidays']}>
      <Routes>
        <Route path="/settings/*" element={<SettingsModule />} />
      </Routes>
    </MemoryRouter>,
  );
const type = (label: string, value: string) => fireEvent.change(screen.getByLabelText(label), { target: { value } });
const click = (name: string) => fireEvent.click(screen.getByRole('button', { name }));
const rows = () => [...document.querySelectorAll('tbody tr')].map((row) => row.textContent);
const shown = () => screen.findByText('Quốc khánh');
const message = () => useFloatMessages.getState().items.at(-1);

describe('ngày lễ', () => {
  it('chỉ Superadmin thấy', async () => {
    useSession.setState({ user: { ...FAKE_USER, role: 'admin' } });
    open();
    expect(await screen.findByText('Trang không tồn tại')).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Ngày lễ' })).not.toBeInTheDocument();
  });

  it('hiện theo năm đang chọn', async () => {
    open();
    await shown();
    const table = screen.getByRole('table', { name: 'Ngày lễ' });
    expect(within(table).getAllByRole('columnheader').map((th) => th.textContent)).toEqual(['Ngày', 'Thứ', 'Tên ngày lễ', 'Xóa']);
    expect(rows()).toHaveLength(1);
    expect(rows()[0]).toContain(`02/09/${year}`);
    click('Năm sau');
    expect(rows()[0]).toContain('Tết Dương lịch');
  });

  it('thêm một khoảng ngày; thiếu ngày kết thúc thì một ngày', async () => {
    open();
    await shown();
    type('Từ ngày', `${year}-02-06`);
    type('Đến ngày', `${year}-02-08`);
    type('Tên ngày lễ', 'Tết');
    click('Thêm');
    await waitFor(() => expect(rows()).toHaveLength(4));
    expect(api.holidays.filter((h) => h.name === 'Tết')).toHaveLength(3);
    expect(message()).toMatchObject({ highlight: 'success', timeout: 5 });
    type('Từ ngày', `${year}-04-30`);
    type('Tên ngày lễ', 'Giải phóng');
    click('Thêm');
    await waitFor(() => expect(rows()).toHaveLength(5));
  });

  it('nhập sai thì báo tại chỗ, không gọi API', async () => {
    open();
    await shown();
    click('Thêm');
    expect(screen.getByRole('alert')).toHaveTextContent('Cần ngày bắt đầu và tên.');
    type('Từ ngày', `${year}-03-02`);
    type('Đến ngày', `${year}-03-01`);
    type('Tên ngày lễ', 'x');
    click('Thêm');
    expect(screen.getByRole('alert')).toHaveTextContent('Đến ngày phải từ ngày bắt đầu, tối đa 31 ngày.');
    expect(api.holidays).toHaveLength(2);
  });

  it('xóa phải xác nhận', async () => {
    open();
    await shown();
    click(`Xóa ngày 02/09/${year}`);
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Xóa' }));
    await waitFor(() => expect(screen.queryByText('Quốc khánh')).not.toBeInTheDocument());
    expect(api.holidays).toHaveLength(1);
  });
});
