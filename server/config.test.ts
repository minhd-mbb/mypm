// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { isLocalDatabase, loadConfig } from './config';

const LOCAL = 'postgresql://mypm:mat-khau-local@127.0.0.1:5432/mypm';
const RUN = 'postgresql://user:mat-khau-chay@pooler.example.test:6543/postgres';
const MIGRATE = 'postgresql://user:mat-khau-migration@pooler.example.test:5432/postgres';
const env = (patch: Record<string, string | undefined> = {}) => ({
  DB_TARGET: 'local',
  LOCAL_DATABASE_URL: LOCAL,
  SUPABASE_DATABASE_URL: RUN,
  SUPABASE_MIGRATION_URL: MIGRATE,
  APP_ORIGIN: undefined as string | undefined,
  SUPABASE_CA_FILE: undefined as string | undefined,
  ...patch,
});

const supabaseEnv = (patch: Record<string, string | undefined> = {}) =>
  env({ DB_TARGET: 'supabase', APP_ORIGIN: 'https://app.example.test', SUPABASE_CA_FILE: 'D:/chung-chi.crt', ...patch });

describe('loadConfig', () => {
  it('đích local dùng một chuỗi cho cả chạy và migration', () => {
    expect(loadConfig(env())).toEqual({
      target: 'local',
      databaseUrl: LOCAL,
      migrationUrl: LOCAL,
      apiPort: 8787,
      appOrigin: 'http://localhost:5173',
      caFile: null,
    });
  });

  it('đích supabase dùng chuỗi chạy và chuỗi migration riêng', () => {
    expect(loadConfig(supabaseEnv())).toMatchObject({
      caFile: 'D:/chung-chi.crt',
      target: 'supabase',
      databaseUrl: RUN,
      migrationUrl: MIGRATE,
    });
  });

  it.each([undefined, '', 'Local', 'prod'])('DB_TARGET=%j thì dừng, không tự chọn', (DB_TARGET) => {
    expect(() => loadConfig(env({ DB_TARGET }))).toThrow('DB_TARGET');
  });

  it.each([
    ['local', 'LOCAL_DATABASE_URL'],
    ['supabase', 'SUPABASE_DATABASE_URL'],
    ['supabase', 'SUPABASE_MIGRATION_URL'],
  ])('đích %s thiếu %s thì nêu đúng tên biến', (DB_TARGET, name) => {
    expect(() => loadConfig(env({ DB_TARGET, [name]: '' }))).toThrow(name);
  });

  it('đích local chỉ cần biến của local', () => {
    expect(loadConfig({ DB_TARGET: 'local', LOCAL_DATABASE_URL: LOCAL }).target).toBe('local');
  });

  it('đích local không được trỏ ra máy khác', () => {
    expect(() => loadConfig(env({ LOCAL_DATABASE_URL: RUN }))).toThrow('LOCAL_DATABASE_URL');
  });

  it.each(['khong-phai-url', 'https://127.0.0.1/mypm', 'postgresql://mypm:x@127.0.0.1:5432'])(
    'chuỗi sai dạng %j thì lỗi',
    (url) => {
      expect(() => loadConfig(env({ LOCAL_DATABASE_URL: url }))).toThrow('LOCAL_DATABASE_URL');
    },
  );

  it('APP_ORIGIN đọc được', () => {
    expect(loadConfig(env({ APP_ORIGIN: 'http://localhost:5174' })).appOrigin).toBe('http://localhost:5174');
  });

  it.each(['localhost:5173', 'http://localhost:5173/', 'https://app.example.test/duong-dan', 'ftp://x'])(
    'APP_ORIGIN=%j thì lỗi',
    (APP_ORIGIN) => {
      expect(() => loadConfig(env({ APP_ORIGIN }))).toThrow('APP_ORIGIN');
    },
  );

  it.each(['APP_ORIGIN', 'SUPABASE_CA_FILE'])('đích supabase bắt buộc có %s', (name) => {
    expect(() => loadConfig(supabaseEnv({ [name]: '' }))).toThrow(name);
  });

  it('bỏ dấu nháy bao quanh đường dẫn chứng chỉ', () => {
    expect(loadConfig(supabaseEnv({ SUPABASE_CA_FILE: '"D:/chung-chi.crt"' })).caFile).toBe('D:/chung-chi.crt');
  });

  it('API_PORT đọc được', () => {
    expect(loadConfig(env({ API_PORT: '9000' })).apiPort).toBe(9000);
  });

  it.each(['0', '70000', 'abc', '80.5'])('API_PORT=%j thì lỗi', (API_PORT) => {
    expect(() => loadConfig(env({ API_PORT }))).toThrow('API_PORT');
  });

  it.each([
    env({ LOCAL_DATABASE_URL: RUN }),
    env({ LOCAL_DATABASE_URL: 'mat-khau-lo-ra' }),
    env({ DB_TARGET: 'supabase', SUPABASE_MIGRATION_URL: 'mysql://u:mat-khau-lo-ra@h/db' }),
    env({ DB_TARGET: 'mat-khau-dat-nham' }),
  ])('thông báo lỗi không chứa giá trị của biến', (bad) => {
    try {
      loadConfig(bad);
      expect.unreachable();
    } catch (error) {
      expect((error as Error).message).not.toMatch(/mat-khau|example\.test/);
    }
  });
});

describe('isLocalDatabase', () => {
  it.each(['postgresql://u:p@127.0.0.1/db', 'postgres://u:p@localhost:5432/db', 'postgresql://u:p@[::1]:5432/db'])(
    '%s là máy local',
    (url) => {
      expect(isLocalDatabase(url)).toBe(true);
    },
  );

  it.each([
    RUN,
    'postgresql://u:p@localhost.example.test/db',
    'postgresql://localhost:p@db.example.test/db',
    // Tham số host ghi đè máy chủ trong URL.
    'postgresql://u:p@127.0.0.1/db?host=db.example.test',
    'khong-phai-url',
  ])('%s không phải máy local', (url) => {
    expect(isLocalDatabase(url)).toBe(false);
  });
});
