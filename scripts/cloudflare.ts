/** Quy tắc của các lệnh Cloudflare: tạo cấu hình, kiểm trước khi deploy, chạy thử trên máy. */
import { isLocalDatabase } from '../server/config';

export const PLACEHOLDER_ID = 'ID_HYPERDRIVE_CUA_BAN';
export const CONFIG_FILE = 'wrangler.jsonc';
export const EXAMPLE_FILE = 'wrangler.example.jsonc';

/**
 * Không chỉ định thì Wrangler tự đọc `.env` và `.env.local` (có chuỗi kết nối) ở mọi lệnh. Trỏ nó tới
 * một file rỗng; file phải có thật vì Node cũng tự đọc tham số này.
 */
const NO_ENV_FILE = ['--env-file', 'wrangler.empty.env'];

export const devArgs = (port: string): string[] => [
  'dev',
  '--config',
  EXAMPLE_FILE,
  ...NO_ENV_FILE,
  '--port',
  port,
  '--var',
  `APP_ORIGIN:http://localhost:${port}`,
  '--var',
  'DB_TARGET:local',
];

export const deployArgs = (): string[] => ['deploy', '--config', CONFIG_FILE, ...NO_ENV_FILE];

const HOW_TO = `Tạo ${CONFIG_FILE} bằng: npm run cf:config -- <ID Hyperdrive> (xem docs/DEPLOY_CLOUDFLARE.md).`;
const HYPERDRIVE_ID = /^[0-9a-f]{32}$/;

export function withHyperdriveId(example: string, id: string): string {
  const value = id.trim();
  // Không in lại giá trị: người dùng có thể dán nhầm chuỗi kết nối.
  if (!HYPERDRIVE_ID.test(value)) throw new Error('ID Hyperdrive gồm 32 ký tự 0-9, a-f.');
  return example.replace(PLACEHOLDER_ID, value);
}

/** Lý do chưa deploy được; `null` khi cấu hình đủ. */
export function deployProblem(config: string | null): string | null {
  if (config === null) return `Chưa có ${CONFIG_FILE}. ${HOW_TO}`;
  if (config.includes(PLACEHOLDER_ID) || !config.includes('"HYPERDRIVE"')) {
    return `${CONFIG_FILE} chưa khai Hyperdrive. ${HOW_TO}`;
  }
  return null;
}

type Env = Record<string, string | undefined>;

/**
 * Biến môi trường cho `wrangler dev`: chỉ nối database trên máy này, không đưa biến trong file nào vào
 * Worker. Việc Wrangler tự đọc file được chặn ở tham số (`devArgs`).
 */
export function workerDevEnv(env: Env): Env {
  const url = env.LOCAL_DATABASE_URL?.trim() ?? '';
  if (!isLocalDatabase(url)) {
    throw new Error('Biến LOCAL_DATABASE_URL trong .env.local phải trỏ tới database trên máy này.');
  }
  const child = Object.fromEntries(
    Object.entries(env).filter(([key]) => !/^(SUPABASE_|LOCAL_|TEST_)/.test(key)),
  );
  return {
    ...child,
    CLOUDFLARE_HYPERDRIVE_LOCAL_CONNECTION_STRING_HYPERDRIVE: url,
    CLOUDFLARE_LOAD_DEV_VARS_FROM_DOT_ENV: 'false',
    WRANGLER_SEND_METRICS: 'false',
  };
}
