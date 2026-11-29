// @vitest-environment node
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { deployArgs, deployProblem, devArgs, PLACEHOLDER_ID, withHyperdriveId, workerDevEnv } from './cloudflare';

const example = readFileSync(new URL('../wrangler.example.jsonc', import.meta.url), 'utf8');
const ID = '0123456789abcdef0123456789abcdef';
const LOCAL = 'postgresql://mypm:bi-mat@127.0.0.1:5432/mypm';
const REMOTE = 'postgresql://u:bi-mat@pooler.example.test:6543/postgres';
/** File JSONC trong repo chỉ dùng chú thích nguyên dòng. */
const parse = (text: string) => JSON.parse(text.replace(/^\s*\/\/.*$/gm, ''));

describe('cấu hình mẫu', () => {
  it('đúng theo thiết kế, không chứa giá trị riêng', () => {
    expect(parse(example)).toMatchObject({
      main: 'server/worker.ts',
      compatibility_flags: ['nodejs_compat'],
      preview_urls: false,
      assets: { directory: './dist', not_found_handling: 'single-page-application', run_worker_first: ['/api/*'] },
      hyperdrive: [{ binding: 'HYPERDRIVE', id: PLACEHOLDER_ID }],
      vars: { DB_TARGET: 'supabase' },
    });
    expect(parse(example).vars).not.toHaveProperty('APP_ORIGIN');
    expect(example).not.toMatch(/[0-9a-f]{32}|postgres(ql)?:\/\/|workers\.dev\//);
  });
});

describe('withHyperdriveId', () => {
  it('điền ID vào file mẫu', () => {
    expect(parse(withHyperdriveId(example, ` ${ID} `)).hyperdrive[0].id).toBe(ID);
  });

  it.each(['', 'abc', `${ID}0`, ID.toUpperCase().replace('A', 'G'), REMOTE])('từ chối %j mà không in lại', (id) => {
    expect(() => withHyperdriveId(example, id)).toThrow('32 ký tự');
    expect(() => withHyperdriveId(example, id)).not.toThrow(/bi-mat/);
  });
});

describe('deployProblem', () => {
  it('cấu hình đủ thì được deploy', () => {
    expect(deployProblem(withHyperdriveId(example, ID))).toBeNull();
  });

  it.each([
    ['chưa có file', null],
    ['còn giá trị mẫu', example],
    ['không khai Hyperdrive', '{ "name": "mypm" }'],
  ])('%s thì dừng và chỉ cách sửa', (_, config) => {
    expect(deployProblem(config)).toContain('cf:config');
  });
});

describe('workerDevEnv', () => {
  const base = {
    PATH: '/bin',
    DB_TARGET: 'supabase',
    LOCAL_DATABASE_URL: LOCAL,
    TEST_DATABASE_URL: `${LOCAL}_test`,
    SUPABASE_DATABASE_URL: REMOTE,
    SUPABASE_MIGRATION_URL: REMOTE,
    SUPABASE_CA_FILE: 'ca.crt',
  };

  it('luôn nối database local, dù DB_TARGET=supabase', () => {
    const env = workerDevEnv(base);
    expect(env.CLOUDFLARE_HYPERDRIVE_LOCAL_CONNECTION_STRING_HYPERDRIVE).toBe(LOCAL);
    expect(env.PATH).toBe('/bin');
  });

  it('tắt nạp biến cho Worker và bỏ chuỗi kết nối khác khỏi môi trường tiến trình con', () => {
    const env = workerDevEnv(base);
    expect(env.CLOUDFLARE_LOAD_DEV_VARS_FROM_DOT_ENV).toBe('false');
    expect(env.WRANGLER_SEND_METRICS).toBe('false');
    expect(Object.keys(env).filter((key) => /^(SUPABASE_|LOCAL_|TEST_)/.test(key))).toEqual([]);
  });

  it.each([undefined, '', REMOTE, 'postgresql://u:bi-mat@127.0.0.1/db?host=db.example.test'])(
    'LOCAL_DATABASE_URL=%j thì dừng, không in giá trị',
    (url) => {
      const run = () => workerDevEnv({ ...base, LOCAL_DATABASE_URL: url });
      expect(run).toThrow('LOCAL_DATABASE_URL');
      expect(run).not.toThrow(/bi-mat/);
    },
  );
});

describe('lệnh gọi Wrangler', () => {
  // Không chỉ định thì Wrangler tự đọc .env và .env.local ở mọi lệnh.
  it.each([
    ['dev', devArgs('8790')],
    ['deploy', deployArgs()],
  ])('%s chỉ được đọc file môi trường rỗng của repo', (command, args) => {
    expect(args[0]).toBe(command);
    expect(args.slice(args.indexOf('--env-file'), args.indexOf('--env-file') + 2)).toEqual(['--env-file', 'wrangler.empty.env']);
    expect(args.filter((arg) => arg === '--env-file')).toHaveLength(1);
  });

  // Node tự đọc `--env-file` nên file phải có thật; và không được đặt biến nào.
  it('file môi trường rỗng có trong repo, chỉ gồm chú thích', () => {
    const file = readFileSync(new URL('../wrangler.empty.env', import.meta.url), 'utf8');
    expect(file.split(/\r?\n/).filter((line) => line.trim() && !line.startsWith('#'))).toEqual([]);
  });

  it('dev chạy trên máy với cấu hình mẫu', () => {
    expect(devArgs('8790')).toEqual(
      expect.arrayContaining(['wrangler.example.jsonc', '8790', 'APP_ORIGIN:http://localhost:8790', 'DB_TARGET:local']),
    );
    expect(devArgs('8790')).not.toContain('--remote');
  });

  it('deploy dùng cấu hình thật', () => {
    expect(deployArgs()).toEqual(expect.arrayContaining(['--config', 'wrangler.jsonc']));
  });

  it('mọi lệnh wrangler trong hướng dẫn cũng chỉ định file môi trường', () => {
    const guide = readFileSync(new URL('../docs/DEPLOY_CLOUDFLARE.md', import.meta.url), 'utf8');
    const commands = guide.split(/\r?\n/).filter((line) => line.includes('npx wrangler'));
    expect(commands.length).toBeGreaterThan(4);
    for (const command of commands) expect(command).toContain('--env-file wrangler.empty.env');
  });
});
