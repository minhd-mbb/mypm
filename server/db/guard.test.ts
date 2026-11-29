// @vitest-environment node
import { describe, expect, it, vi } from 'vitest';
import type { Config } from '../config';
import { authorize, permission, requireTestDatabaseUrl, type Action } from './guard';

const LOCAL = 'postgresql://mypm:bi-mat@127.0.0.1:5432/mypm';
const REMOTE = 'postgresql://u:bi-mat@db.example.test:5432/postgres';
const config = (patch: Partial<Config> = {}): Config => ({
  target: 'local',
  databaseUrl: LOCAL,
  migrationUrl: LOCAL,
  apiPort: 8787,
  appOrigin: 'http://localhost:5173',
  caFile: null,
  ...patch,
});

const ACTIONS: Action[] = ['serve', 'check', 'migrate', 'seed', 'reset', 'rollback', 'user'];
const supabase = config({ target: 'supabase', databaseUrl: REMOTE, migrationUrl: REMOTE, caFile: 'ca.crt' });

describe('quyền của từng lệnh', () => {
  it.each(ACTIONS)('local: %s được chạy', (action) => {
    expect(permission(config(), action)).toBe('allow');
  });

  it.each(ACTIONS)('local nhưng chuỗi trỏ máy khác: %s bị cấm', (action) => {
    expect(permission(config({ databaseUrl: REMOTE }), action)).toBe('forbid');
    expect(permission(config({ migrationUrl: REMOTE }), action)).toBe('forbid');
  });

  it.each([
    ['serve', 'allow'],
    ['check', 'allow'],
    ['migrate', 'confirm'],
    ['seed', 'confirm'],
    ['user', 'confirm'],
    ['reset', 'forbid'],
    ['rollback', 'forbid'],
  ] as const)('Supabase: %s là %s', (action, verdict) => {
    expect(permission(supabase, action)).toBe(verdict);
  });
});

describe('authorize', () => {
  const answer = (text: string) => vi.fn(async () => text);

  it('lệnh được phép thì không hỏi', async () => {
    const ask = answer('');
    await authorize(config(), 'reset', ask);
    await authorize(supabase, 'check', ask);
    expect(ask).not.toHaveBeenCalled();
  });

  it('gõ đúng supabase thì chạy tiếp', async () => {
    const ask = answer(' supabase ');
    await expect(authorize(supabase, 'migrate', ask)).resolves.toBeUndefined();
    expect(ask).toHaveBeenCalledOnce();
  });

  it.each(['', 'y', 'yes', 'Supabase', 'local'])('trả lời %j thì dừng', async (text) => {
    await expect(authorize(supabase, 'seed', answer(text))).rejects.toThrow('chưa ghi gì');
  });

  it('không hỏi được (không phải cửa sổ lệnh) thì dừng', async () => {
    const ask = () => Promise.reject(new Error('Chạy lệnh này trực tiếp trong cửa sổ lệnh.'));
    await expect(authorize(supabase, 'user', ask)).rejects.toThrow('cửa sổ lệnh');
  });

  it.each(['reset', 'rollback'] as const)('%s trên Supabase bị cấm dù trả lời gì', async (action) => {
    const ask = answer('supabase');
    await expect(authorize(supabase, action, ask)).rejects.toThrow('cấm');
    expect(ask).not.toHaveBeenCalled();
  });
});

describe('requireTestDatabaseUrl', () => {
  it('nhận database local có tên kết thúc bằng _test', () => {
    const url = `${LOCAL}_test`;
    expect(requireTestDatabaseUrl({ TEST_DATABASE_URL: url })).toBe(url);
  });

  it.each([undefined, '', LOCAL, `${REMOTE}_test`, 'postgresql://u:bi-mat@127.0.0.1/test_mypm', 'x_test'])(
    'từ chối %j mà không in giá trị',
    (value) => {
      try {
        requireTestDatabaseUrl({ TEST_DATABASE_URL: value });
        expect.unreachable();
      } catch (error) {
        expect((error as Error).message).toContain('TEST_DATABASE_URL');
        expect((error as Error).message).not.toContain('bi-mat');
      }
    },
  );
});
