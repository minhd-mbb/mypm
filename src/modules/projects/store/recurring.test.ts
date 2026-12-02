import { beforeEach, describe, expect, it, vi } from 'vitest';
import { resetStore, type FakeApi } from '../../../test/api';
import { task } from '../../../test/recurring';
import { useRecurring } from './recurring';

let api: FakeApi;
const state = () => useRecurring.getState();
const A = task({ id: 'n-a', name: 'Việc A', abbr: 'A' });
const B = task({ id: 'n-b', name: 'Việc B', abbr: 'B' });

beforeEach(() => {
  api = resetStore();
  useRecurring.setState({ tasks: {}, marks: {}, range: null, loadError: false });
});

describe('load', () => {
  it('đặt việc, dấu và khoảng ngày đang xem', async () => {
    api.recurring = { 'n-a': A, 'n-b': B };
    api.recurringMarks.push('n-a@2026-12-09', 'n-a@2027-03-01');
    await state().load('2026-12-01', '2026-12-31');
    expect(Object.keys(state().tasks).sort()).toEqual(['n-a', 'n-b']);
    expect(state().marks).toEqual({ 'n-a@2026-12-09': true });
    expect(state().range).toEqual({ from: '2026-12-01', to: '2026-12-31' });
  });

  it('lỗi thì giữ nguyên dữ liệu đang có và không ném', async () => {
    useRecurring.setState({ tasks: { 'n-a': A }, marks: { 'n-a@2026-12-09': true }, range: { from: '2026-12-01', to: '2026-12-31' } });
    api.failReads = true;
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    await expect(state().load('2027-01-01', '2027-01-31')).resolves.toBeUndefined();
    expect(Object.keys(state().tasks)).toEqual(['n-a']);
    expect(state().range).toEqual({ from: '2026-12-01', to: '2026-12-31' });
  });

  it('lỗi tải đặt loadError; tải lại thành công thì xóa; retry tải lại khoảng gần nhất', async () => {
    api.recurring = { 'n-a': A };
    api.failReads = true;
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    await state().load('2026-12-01', '2026-12-31');
    expect(state().loadError).toBe(true);
    expect(state().range).toBeNull();
    api.failReads = false;
    await state().retry();
    expect(state().loadError).toBe(false);
    expect(state().range).toEqual({ from: '2026-12-01', to: '2026-12-31' });
    expect(Object.keys(state().tasks)).toEqual(['n-a']);
  });

  it('đổi khoảng liên tục: kết quả của lần tải cũ không đè lần mới', async () => {
    api.recurring = { 'n-a': A };
    api.recurringMarks.push('n-a@2026-12-09', 'n-a@2027-01-13');
    let release = () => {};
    const slow = new Promise<void>((resolve) => (release = resolve));
    const original = fetch;
    vi.stubGlobal('fetch', async (url: string, init?: RequestInit) => {
      const response = await original(url, init);
      if (url.includes('from=2026-12-01')) await slow;
      return response;
    });
    const first = state().load('2026-12-01', '2026-12-31');
    await vi.waitFor(() => expect(api.recurringReads).toBe(1));
    await state().load('2027-01-01', '2027-01-31');
    release();
    await first;
    expect(state().range).toEqual({ from: '2027-01-01', to: '2027-01-31' });
    expect(state().marks).toEqual({ 'n-a@2027-01-13': true });
  });

  it('kết quả tải cũ hơn một thao tác ghi vừa xong thì không đè mất thao tác đó', async () => {
    api.recurring = { 'n-a': A };
    let release = () => {};
    const slow = new Promise<void>((resolve) => (release = resolve));
    const original = fetch;
    let held = false;
    vi.stubGlobal('fetch', async (url: string, init?: RequestInit) => {
      const response = await original(url, init);
      if (!held && url.startsWith('/api/recurring?')) {
        held = true;
        await slow;
      }
      return response;
    });
    const loading = state().load('2026-12-01', '2026-12-31');
    await vi.waitFor(() => expect(api.recurringReads).toBe(1));
    await state().save(B);
    release();
    await loading;
    expect(Object.keys(state().tasks).sort()).toEqual(['n-a', 'n-b']);
  });
});

describe('save', () => {
  it('việc mới thì tạo, việc đã có thì sửa; chỉ đổi store sau khi API nhận', async () => {
    let release = () => {};
    api.recurringHold = new Promise((resolve) => (release = resolve));
    const pending = state().save(A);
    await vi.waitFor(() => expect(api.recurringCalls).toContain('POST /api/recurring'));
    expect(state().tasks).toEqual({});
    release();
    expect(await pending).toEqual({ ok: true });
    expect(state().tasks['n-a']).toEqual(A);
    api.recurringHold = null;
    expect(await state().save({ ...A, name: 'Đã đổi' })).toEqual({ ok: true });
    expect(api.recurringCalls).toContain('PATCH /api/recurring/n-a');
    expect(state().tasks['n-a'].name).toBe('Đã đổi');
    expect(api.recurring['n-a'].name).toBe('Đã đổi');
  });

  it('server đã ghi bản cũ cùng mã (lần gửi trước mất phản hồi): gửi tiếp phần mới, không mất chỉnh sửa', async () => {
    api.recurring = { 'n-a': A };
    const edited = { ...A, name: 'Tên sửa sau khi mất phản hồi' };
    expect(await state().save(edited)).toEqual({ ok: true });
    expect(state().tasks['n-a']).toEqual(edited);
    expect(api.recurring['n-a']).toEqual(edited);
    expect(api.recurringCalls).toEqual(['POST /api/recurring', 'PATCH /api/recurring/n-a']);
  });

  it('tạo mới bình thường chỉ gọi một lần POST', async () => {
    expect(await state().save(A)).toEqual({ ok: true });
    expect(api.recurringCalls).toEqual(['POST /api/recurring']);
  });

  it('lỗi thì trả câu báo và không đổi store', async () => {
    api.failWrites = true;
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    expect(await state().save(A)).toEqual({ ok: false, error: 'Chưa lưu được. Thử lại.' });
    expect(state().tasks).toEqual({});
  });

  it('API từ chối kèm lý do thì trả đúng lý do', async () => {
    api.createError = 'Mã việc đã được dùng.';
    expect(await state().save(A)).toEqual({ ok: false, error: 'Mã việc đã được dùng.' });
  });
});

describe('remove', () => {
  it('xóa việc và dấu của nó; việc khác còn', async () => {
    api.recurring = { 'n-a': A, 'n-b': B };
    await state().load('2026-12-01', '2026-12-31');
    useRecurring.setState((s) => ({ marks: { ...s.marks, 'n-a@2026-12-09': true, 'n-b@2026-12-09': true } }));
    expect(await state().remove('n-a')).toEqual({ ok: true });
    expect(Object.keys(state().tasks)).toEqual(['n-b']);
    expect(state().marks).toEqual({ 'n-b@2026-12-09': true });
  });

  it('lỗi thì giữ nguyên', async () => {
    useRecurring.setState({ tasks: { 'n-a': A } });
    api.failWrites = true;
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    expect((await state().remove('n-a')).ok).toBe(false);
    expect(Object.keys(state().tasks)).toEqual(['n-a']);
  });
});

describe('setMark', () => {
  it('bật rồi tắt dấu của một lần xuất hiện', async () => {
    api.recurring = { 'n-a': A };
    expect(await state().setMark('n-a', '2026-12-09', true)).toEqual({ ok: true });
    expect(state().marks).toEqual({ 'n-a@2026-12-09': true });
    expect(api.recurringMarks).toEqual(['n-a@2026-12-09']);
    expect(await state().setMark('n-a', '2026-12-09', false)).toEqual({ ok: true });
    expect(state().marks).toEqual({});
  });

  it('bị từ chối hoặc lỗi thì giữ nguyên', async () => {
    api.createError = 'Chưa đến ngày này.';
    expect(await state().setMark('n-a', '2099-01-01', true)).toEqual({ ok: false, error: 'Chưa đến ngày này.' });
    api.createError = null;
    api.failWrites = true;
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    expect((await state().setMark('n-a', '2026-12-09', true)).ok).toBe(false);
    expect(state().marks).toEqual({});
  });
});
