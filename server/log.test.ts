// @vitest-environment node
import { describe, expect, it, vi } from 'vitest';
import { errorText, logError } from './log';

const SECRET = 'mat-khau-bi-mat';

describe('errorText', () => {
  it('lỗi database của Drizzle: chỉ còn mã, không có câu lệnh hay tham số', () => {
    const error = Object.assign(new Error(`Failed query: select 1\nparams: ${SECRET}`), {
      query: 'select 1',
      params: [SECRET],
      cause: { code: '22021', message: SECRET },
    });
    expect(errorText(error)).not.toContain(SECRET);
    expect(errorText(error)).not.toContain('select');
    expect(errorText(error)).toContain('22021');
  });

  it('lỗi của thư viện postgres: chỉ còn mã', () => {
    const error = Object.assign(new Error(`invalid input: ${SECRET}`), { name: 'PostgresError', code: '22P02' });
    expect(errorText(error)).not.toContain(SECRET);
    expect(errorText(error)).toContain('22P02');
  });

  it('lỗi thường: giữ lý do, che chuỗi kết nối', () => {
    const text = errorText(new Error('connect postgresql://mypm:bi-mat@127.0.0.1:5432/mypm'));
    expect(text).toContain('connect');
    expect(text).not.toContain('bi-mat');
  });

  it('che tên máy chủ Supabase trong lỗi kết nối', () => {
    const error = Object.assign(new Error('write CONNECT_TIMEOUT aws-0-vung.pooler.supabase.com:6543'), { code: 'CONNECT_TIMEOUT' });
    expect(errorText(error)).not.toContain('aws-0-vung');
    expect(errorText(new Error('getaddrinfo ENOTFOUND db.abcxyz.supabase.co'))).not.toContain('abcxyz');
    expect(errorText(error)).toContain('CONNECT_TIMEOUT');
  });

  it.each([undefined, null, 'chuỗi'])('không hỏng với %j', (value) => {
    expect(typeof errorText(value)).toBe('string');
  });

  it('logError ghi nơi lỗi và nội dung đã lọc', () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    logError('api', Object.assign(new Error(SECRET), { query: 'q' }));
    expect(log).toHaveBeenCalledOnce();
    expect(JSON.stringify(log.mock.calls)).toContain('api');
    expect(JSON.stringify(log.mock.calls)).not.toContain(SECRET);
  });
});
