import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { addDays, formatDate, todayIso, weekday } from '../../../shared/lib/dates';
import { useFloatMessages } from '../../../shared/lib/floatMessage';
import { useNotice } from '../../../shared/lib/notice';
import { resetStore, type FakeApi } from '../../../test/api';
import { task } from '../../../test/recurring';
import type { RecurringTask } from '../domain/recurrence';
import { useData } from '../store/data';
import { useRecurring } from '../store/recurring';
import { RecurringPanel } from './RecurringPanel';

const TODAY = todayIso();
let api: FakeApi;
const onClose = vi.fn();

const open = (taskId: string | null = null, date: string | null = null, defaultItemId = 's1') =>
  render(<RecurringPanel taskId={taskId} date={date} defaultItemId={defaultItemId} onClose={onClose} />);
const withTask = (patch: Partial<RecurringTask> = {}) => {
  const value = task(patch);
  api.recurring[value.id] = value;
  useRecurring.setState({ tasks: { [value.id]: value } });
  return value;
};
const text = (label: string) => screen.getByRole('textbox', { name: label }) as HTMLInputElement;
const date = (label: string) => screen.getByLabelText(label) as HTMLInputElement;
const button = (label: string) => screen.getByRole('button', { name: label });
const type = async (label: string, value: string) => {
  await userEvent.clear(text(label));
  await userEvent.type(text(label), value);
};
const fillNew = async () => {
  await type('Tên', 'Báo cáo tuần');
  await type('Viết tắt', 'BCT');
};
const question = () => screen.queryByRole('dialog', { name: 'Lưu thay đổi?' });

beforeEach(() => {
  api = resetStore();
  useRecurring.setState({ tasks: {}, marks: {}, range: null });
  useNotice.setState({ notice: null });
  onClose.mockReset();
});

describe('RecurringPanel: tạo mới', () => {
  it('mặc định: bắt đầu hôm nay, mỗi 1 tuần, kết thúc để trống, Save khóa', () => {
    open();
    expect(screen.getByRole('dialog', { name: 'Thêm công việc lặp lại' })).toBeInTheDocument();
    expect(date('Ngày bắt đầu').value).toBe(TODAY);
    expect(date('Ngày kết thúc').value).toBe('');
    expect(screen.getByRole('spinbutton', { name: 'Chu kỳ lặp' })).toHaveValue(1);
    expect(screen.getByRole('combobox', { name: 'Đơn vị lặp' })).toHaveValue('week');
    expect(button('Save')).toBeDisabled();
    expect(text('Viết tắt')).toHaveAttribute('maxlength', '7');
    expect(text('Tên')).toBeRequired();
    expect(text('Viết tắt')).toBeRequired();
    expect(screen.queryByRole('button', { name: 'Xóa' })).toBeNull();
  });

  it('Save chỉ bật khi đủ tên và viết tắt; viết tắt toàn khoảng trắng thì không đủ', async () => {
    open();
    await type('Tên', 'Báo cáo');
    expect(button('Save')).toBeDisabled();
    await type('Viết tắt', '   ');
    expect(button('Save')).toBeDisabled();
    await type('Viết tắt', 'BC');
    expect(button('Save')).toBeEnabled();
  });

  it('Save tạo việc với dữ liệu đã cắt khoảng trắng, đóng panel và báo', async () => {
    open();
    await type('Tên', '  Báo cáo tuần ');
    await type('Viết tắt', ' BCT ');
    await type('Assignee', ' An ');
    await userEvent.click(button('Save'));
    await waitFor(() => expect(onClose).toHaveBeenCalledOnce());
    const [saved] = Object.values(api.recurring);
    expect(saved).toMatchObject({
      name: 'Báo cáo tuần',
      abbr: 'BCT',
      assignee: 'An',
      status: 'todo',
      start: TODAY,
      end: null,
      rule: { unit: 'week', every: 1 },
    });
    expect(api.recurringCalls).toContain('POST /api/recurring');
    expect(useNotice.getState().notice?.text).toBe('Đã thêm công việc lặp lại “Báo cáo tuần”');
  });

  it('chọn trạng thái bằng nút chọn năm trạng thái', async () => {
    open();
    await fillNew();
    expect(screen.getAllByRole('radio', { name: /^(To Do|In Progress|Done|Cancelled|Hold)$/ })).toHaveLength(5);
    await userEvent.click(screen.getByRole('radio', { name: 'Hold' }));
    await userEvent.click(button('Save'));
    await waitFor(() => expect(onClose).toHaveBeenCalled());
    expect(Object.values(api.recurring)[0].status).toBe('pending');
  });

  it('ngày kết thúc trước ngày bắt đầu (do dời ngày bắt đầu) thì khóa Save và nêu lý do', async () => {
    open();
    await fillNew();
    fireEvent.change(date('Ngày kết thúc'), { target: { value: addDays(TODAY, 5) } });
    expect(button('Save')).toBeEnabled();
    fireEvent.change(date('Ngày bắt đầu'), { target: { value: addDays(TODAY, 10) } });
    expect(button('Save')).toBeDisabled();
    expect(screen.getByText('Ngày kết thúc phải từ ngày bắt đầu trở đi.')).toBeInTheDocument();
  });

  it('Bỏ ngày kết thúc xóa ngày kết thúc', async () => {
    open();
    expect(screen.queryByRole('button', { name: 'Bỏ ngày kết thúc' })).toBeNull();
    fireEvent.change(date('Ngày kết thúc'), { target: { value: addDays(TODAY, 5) } });
    await userEvent.click(button('Bỏ ngày kết thúc'));
    expect(date('Ngày kết thúc').value).toBe('');
    expect(screen.queryByRole('button', { name: 'Bỏ ngày kết thúc' })).toBeNull();
  });

  it('xem trước 3 lần tới và đổi theo luật', async () => {
    open();
    await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Đơn vị lặp' }), 'day');
    const preview = () => screen.getByTestId('recurrence-preview').textContent;
    expect(preview()).toBe(`Các lần tới: ${[0, 1, 2].map((n) => formatDate(addDays(TODAY, n))).join(', ')}`);
    await userEvent.clear(screen.getByRole('spinbutton', { name: 'Chu kỳ lặp' }));
    await userEvent.type(screen.getByRole('spinbutton', { name: 'Chu kỳ lặp' }), '2');
    expect(preview()).toBe(`Các lần tới: ${[0, 2, 4].map((n) => formatDate(addDays(TODAY, n))).join(', ')}`);
  });

  it('luật không hợp lệ thì không xem trước; hết lần thì nói rõ', async () => {
    open();
    await userEvent.clear(screen.getByRole('spinbutton', { name: 'Chu kỳ lặp' }));
    expect(screen.queryByTestId('recurrence-preview')).toBeNull();
    await userEvent.type(screen.getByRole('spinbutton', { name: 'Chu kỳ lặp' }), '1');
    expect(screen.getByTestId('recurrence-preview')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('radio', { name: 'Done' }));
    // Việc đã đóng chỉ còn các lần đến hôm nay: hàng tuần từ hôm nay chỉ còn hôm nay.
    expect(screen.getByTestId('recurrence-preview').textContent).toBe(`Các lần tới: ${formatDate(TODAY)}`);
    fireEvent.change(date('Ngày bắt đầu'), { target: { value: addDays(TODAY, 3) } });
    expect(screen.getByTestId('recurrence-preview').textContent).toBe('Không còn lần tới nào.');
  });

  it('đổi ngày bắt đầu thì thứ và tuần thứ mấy đi theo, trừ khi người dùng đã chọn khác', async () => {
    open();
    await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Đơn vị lặp' }), 'month');
    await userEvent.click(screen.getByRole('radio', { name: /Theo thứ/ }));
    const day = () => screen.getByRole('combobox', { name: 'Thứ' }) as HTMLSelectElement;
    expect(day().value).toBe(String(weekday(TODAY)));
    const later = addDays(TODAY, 1);
    fireEvent.change(date('Ngày bắt đầu'), { target: { value: later } });
    expect(day().value).toBe(String(weekday(later)));
    await userEvent.selectOptions(day(), String((weekday(later) + 2) % 7));
    fireEvent.change(date('Ngày bắt đầu'), { target: { value: addDays(TODAY, 2) } });
    expect(day().value).toBe(String((weekday(later) + 2) % 7));
  });

  it('lưu lỗi thì ở lại, giữ chữ đã gõ, báo; thử lại không tạo hai việc', async () => {
    api.failWrites = true;
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    open();
    await fillNew();
    await userEvent.click(button('Save'));
    expect(await screen.findByRole('alert')).toHaveTextContent('Chưa lưu được. Thử lại.');
    expect(text('Tên')).toHaveValue('Báo cáo tuần');
    expect(onClose).not.toHaveBeenCalled();
    api.failWrites = false;
    await userEvent.click(button('Save'));
    await waitFor(() => expect(onClose).toHaveBeenCalledOnce());
    expect(Object.keys(api.recurring)).toHaveLength(1);
  });

  it('đóng khi còn chữ chưa lưu thì hỏi; không có gì thì đóng thẳng', async () => {
    const view = open();
    await userEvent.click(button('Đóng'));
    expect(onClose).toHaveBeenCalledOnce();
    view.unmount();
    onClose.mockReset();
    open();
    await type('Tên', 'a');
    await userEvent.click(button('Đóng'));
    expect(question()).toBeInTheDocument();
    expect(onClose).not.toHaveBeenCalled();
  });
});

describe('RecurringPanel: việc có sẵn', () => {
  it('hiện đủ trường của việc; Reset bỏ phần chưa lưu; Save gửi PATCH rồi đóng', async () => {
    withTask({ assignee: 'An', description: 'Gửi trước 17:00', end: addDays(TODAY, 90) });
    open('n-viec1');
    expect(screen.getByRole('dialog', { name: 'Chi tiết công việc lặp lại' })).toBeInTheDocument();
    expect(text('Tên').value).toBe('Báo cáo tuần');
    expect(text('Viết tắt').value).toBe('BCT');
    expect(text('Assignee').value).toBe('An');
    expect(text('Mô tả').value).toBe('Gửi trước 17:00');
    expect(date('Ngày bắt đầu').value).toBe('2026-12-02');
    expect(button('Reset')).toBeDisabled();
    expect(button('Save')).toBeDisabled();
    await type('Tên', 'Báo cáo tháng');
    expect(button('Reset')).toBeEnabled();
    await userEvent.click(button('Reset'));
    expect(text('Tên').value).toBe('Báo cáo tuần');
    await type('Tên', 'Báo cáo tháng');
    await userEvent.click(button('Save'));
    await waitFor(() => expect(onClose).toHaveBeenCalledOnce());
    expect(api.recurringCalls).toContain('PATCH /api/recurring/n-viec1');
    expect(api.recurring['n-viec1'].name).toBe('Báo cáo tháng');
    expect(useNotice.getState().notice?.text).toBe('Đã lưu “Báo cáo tháng”');
  });

  it('đóng khi còn sửa dở: Ở lại, Bỏ, Lưu', async () => {
    withTask();
    const view = open('n-viec1');
    await type('Tên', 'Tên mới');
    await userEvent.click(button('Đóng'));
    await userEvent.click(within(question()!).getByRole('button', { name: 'Ở lại' }));
    expect(question()).toBeNull();
    expect(onClose).not.toHaveBeenCalled();
    await userEvent.click(button('Đóng'));
    await userEvent.click(within(question()!).getByRole('button', { name: 'Bỏ' }));
    expect(onClose).toHaveBeenCalledOnce();
    expect(api.recurring['n-viec1'].name).toBe('Báo cáo tuần');
    view.unmount();
    onClose.mockReset();
    open('n-viec1');
    await type('Tên', 'Tên mới');
    await userEvent.click(button('Đóng'));
    await userEvent.click(within(question()!).getByRole('button', { name: 'Lưu' }));
    await waitFor(() => expect(onClose).toHaveBeenCalledOnce());
    expect(api.recurring['n-viec1'].name).toBe('Tên mới');
  });

  it('Xóa có hộp xác nhận nêu rằng dấu đã làm cũng bị xóa; Hủy giữ nguyên', async () => {
    withTask();
    api.recurringMarks.push('n-viec1@2026-12-09');
    open('n-viec1');
    await userEvent.click(button('Xóa'));
    const confirm = screen.getByRole('dialog', { name: 'Xóa “Báo cáo tuần”?' });
    expect(confirm).toHaveTextContent('dấu đã làm');
    await userEvent.click(within(confirm).getByRole('button', { name: 'Hủy' }));
    expect(api.recurring['n-viec1']).toBeDefined();
    await userEvent.click(button('Xóa'));
    await userEvent.click(within(screen.getByRole('dialog', { name: 'Xóa “Báo cáo tuần”?' })).getByRole('button', { name: 'Xóa' }));
    await waitFor(() => expect(onClose).toHaveBeenCalledOnce());
    expect(api.recurring).toEqual({});
    expect(api.recurringMarks).toEqual([]);
    expect(useFloatMessages.getState().items.at(-1)).toMatchObject({ content: 'Đã xóa “Báo cáo tuần”', highlight: 'success', timeout: 5 });
  });

  it('xóa lỗi thì ở lại và báo', async () => {
    withTask();
    api.failWrites = true;
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    open('n-viec1');
    await userEvent.click(button('Xóa'));
    await userEvent.click(within(screen.getByRole('dialog', { name: 'Xóa “Báo cáo tuần”?' })).getByRole('button', { name: 'Xóa' }));
    expect(await screen.findByText('Chưa lưu được. Thử lại.')).toBeInTheDocument();
    expect(onClose).not.toHaveBeenCalled();
  });
});

describe('RecurringPanel: lần xuất hiện', () => {
  /** Việc hàng tuần bắt đầu thứ Tư 2025-01-01: 2025-01-08 là một lần ở quá khứ. */
  const past = () => withTask({ start: '2025-01-01' });
  const daily = () => withTask({ start: TODAY, rule: { ...task().rule, unit: 'day' } });
  const section = () => screen.getByRole('group', { name: /^Lần ngày/ });

  it('không có ngày thì không có mục này', () => {
    past();
    open('n-viec1');
    expect(screen.queryByRole('group', { name: /^Lần ngày/ })).toBeNull();
  });

  it('ngày không phải một lần xuất hiện thì ẩn mục này', () => {
    past();
    open('n-viec1', '2025-01-09');
    expect(screen.queryByRole('group', { name: /^Lần ngày/ })).toBeNull();
  });

  it('quá khứ chưa làm là bỏ lỡ; đánh dấu rồi bỏ đánh dấu gọi API ngay', async () => {
    past();
    open('n-viec1', '2025-01-08');
    expect(section()).toHaveAccessibleName('Lần ngày 08/01/2025');
    expect(section()).toHaveTextContent('Bỏ lỡ');
    await userEvent.click(within(section()).getByRole('button', { name: 'Đánh dấu đã làm' }));
    await waitFor(() => expect(section()).toHaveTextContent('Đã làm'));
    expect(api.recurringMarks).toEqual(['n-viec1@2025-01-08']);
    expect(button('Save')).toBeDisabled();
    await userEvent.click(within(section()).getByRole('button', { name: 'Bỏ đánh dấu' }));
    await waitFor(() => expect(section()).toHaveTextContent('Bỏ lỡ'));
    expect(api.recurringMarks).toEqual([]);
  });

  it('hôm nay chưa làm: đánh dấu được', () => {
    daily();
    open('n-viec1', TODAY);
    expect(section()).toHaveTextContent('Hôm nay, chưa làm');
    expect(within(section()).getByRole('button', { name: 'Đánh dấu đã làm' })).toBeEnabled();
  });

  it('ngày tương lai: nêu chưa đến ngày và khóa nút', () => {
    daily();
    open('n-viec1', addDays(TODAY, 1));
    expect(section()).toHaveTextContent('Chưa đến ngày');
    expect(within(section()).getByRole('button', { name: 'Đánh dấu đã làm' })).toBeDisabled();
  });

  it('API từ chối đánh dấu thì báo lý do và giữ nguyên', async () => {
    past();
    api.createError = 'Ngày này không phải một lần xuất hiện của việc.';
    open('n-viec1', '2025-01-08');
    await userEvent.click(within(section()).getByRole('button', { name: 'Đánh dấu đã làm' }));
    expect(await within(section()).findByRole('alert')).toHaveTextContent('Ngày này không phải một lần xuất hiện của việc.');
    expect(section()).toHaveTextContent('Bỏ lỡ');
  });
});

describe('RecurringPanel: gán cho', () => {
  const target = () => screen.getByRole('combobox', { name: 'Gán cho' }) as HTMLSelectElement;
  const optionValues = () => [...target().options].map((option) => option.value);
  const frame = (id: string) =>
    useData.setState((s) => ({ items: { ...s.items, [id]: { ...s.items[id], frame: true } } }));
  /** Thân các lệnh PATCH đã gửi. */
  const patches = () => {
    const sent: Record<string, unknown>[] = [];
    const real = globalThis.fetch;
    vi.stubGlobal('fetch', async (url: string, init?: RequestInit) => {
      if (init?.method === 'PATCH') sent.push(JSON.parse(init.body as string));
      return real(url, init);
    });
    return sent;
  };

  it('điền sẵn mục đang chọn và lưu theo đó', async () => {
    open(null, null, 's1-p1');
    expect(target()).toHaveValue('s1-p1');
    await fillNew();
    await userEvent.click(button('Save'));
    await waitFor(() => expect(Object.values(api.recurring)[0]?.itemId).toBe('s1-p1'));
  });

  it('ở MyPM để trống, chưa chọn thì chưa Save được', async () => {
    open(null, null, '');
    expect(target()).toHaveValue('');
    await fillNew();
    expect(button('Save')).toBeDisabled();
    await userEvent.selectOptions(target(), 's2');
    expect(button('Save')).toBeEnabled();
  });

  it('chỉ có Space và Project; Space khung không chọn mới được', () => {
    frame('s1');
    open(null, null, '');
    expect(optionValues()).toContain('s1-p1');
    expect(optionValues()).toContain('s2');
    expect(optionValues()).not.toContain('s1');
  });

  it('việc đang gán ở Space khung vẫn giữ lựa chọn đó', () => {
    frame('s1');
    const value = withTask({ itemId: 's1' });
    open(value.id);
    expect(target()).toHaveValue('s1');
    expect(button('Save')).toBeDisabled();
  });

  it('việc cũ chưa gán: sửa được mà không gán, không gửi mục rỗng', async () => {
    const value = withTask({ itemId: null });
    const sent = patches();
    open(value.id);
    expect(target()).toHaveValue('');
    expect(target()).toHaveDisplayValue('Chưa gán');
    await type('Tên', 'Tên mới');
    await userEvent.click(button('Save'));
    await waitFor(() => expect(sent).toHaveLength(1));
    expect(sent[0]).not.toHaveProperty('itemId');
  });

  it('việc đã gán không quay lại Chưa gán', () => {
    const value = withTask({ itemId: 's2' });
    open(value.id);
    expect(optionValues()).not.toContain('');
  });

  it('chưa được gán Space, Project nào thì báo vì sao không tạo được', () => {
    useData.setState({ items: {} });
    open(null, null, '');
    expect(screen.getByText('Bạn chưa được cấp Space hoặc Project nào để gán.')).toBeInTheDocument();
  });
});
