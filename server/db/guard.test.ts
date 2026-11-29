// @vitest-environment node
import { describe, expect, it } from 'vitest';
import type { Config } from '../config';
import { assertLocalTarget, requireTestDatabaseUrl } from './guard';

const LOCAL = 'postgresql://mypm:bi-mat@127.0.0.1:5432/mypm';
const REMOTE = 'postgresql://u:bi-mat@db.example.test:5432/postgres';
const config = (patch: Partial<Config> = {}): Config => ({
  target: 'local',
  databaseUrl: LOCAL,
  migrationUrl: LOCAL,
  apiPort: 8787,
  appOrigin: 'http://localhost:5173',
  ...patch,
});

describe('assertLocalTarget', () => {
  it('cho phép database local', () => {
    expect(() => assertLocalTarget(config())).not.toThrow();
  });

  it.each([
    config({ target: 'supabase', databaseUrl: REMOTE, migrationUrl: REMOTE }),
    config({ migrationUrl: REMOTE }),
    // Đích khai là supabase thì từ chối, kể cả khi chuỗi trỏ về máy này.
    config({ target: 'supabase' }),
  ])('từ chối đích không phải local', (bad) => {
    expect(() => assertLocalTarget(bad)).toThrow(/chưa ghi lên Supabase/);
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
