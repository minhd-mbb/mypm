/**
 * Cấu hình của API khi chạy trên máy (Node). Giá trị đọc từ `.env.local`.
 * Thông báo lỗi chỉ nêu tên biến: giá trị có thể chứa mật khẩu.
 */
export type DbTarget = 'local' | 'supabase';

export interface Config {
  target: DbTarget;
  /** Chuỗi kết nối khi chạy ứng dụng. */
  databaseUrl: string;
  /** Chuỗi kết nối cho migration và nạp dữ liệu mẫu. */
  migrationUrl: string;
  apiPort: number;
  /** Địa chỉ web được phép gửi request ghi. */
  appOrigin: string;
  /** File chứng chỉ CA để xác minh máy chủ Supabase; `null` khi chạy local. */
  caFile: string | null;
}

type Env = Record<string, string | undefined>;

const DEFAULT_API_PORT = 8787;
const LOCAL_APP_ORIGIN = 'http://localhost:5173';
const MAX_PORT = 65535;
const LOCAL_HOSTS = new Set(['127.0.0.1', 'localhost', '[::1]']);

function parseDatabaseUrl(value: string): URL | null {
  try {
    const url = new URL(value);
    return url.protocol === 'postgres:' || url.protocol === 'postgresql:' ? url : null;
  } catch {
    // Không phải URL: người gọi báo lỗi kèm tên biến.
    return null;
  }
}

/** Chuỗi kết nối chỉ trỏ tới máy đang chạy. */
export function isLocalDatabase(value: string): boolean {
  const url = parseDatabaseUrl(value);
  // Tham số `host` ghi đè máy chủ trong URL nên không được chấp nhận.
  return url !== null && LOCAL_HOSTS.has(url.hostname) && !url.searchParams.has('host');
}

function requireUrl(env: Env, name: string): string {
  const value = env[name]?.trim();
  if (!value) throw new Error(`Thiếu biến ${name} trong .env.local.`);
  const url = parseDatabaseUrl(value);
  if (!url || url.pathname.length <= 1) {
    throw new Error(`Biến ${name} phải có dạng postgresql://<user>:<mật khẩu>@<máy>:<cổng>/<database>.`);
  }
  return value;
}

function readPort(value: string | undefined): number {
  if (!value?.trim()) return DEFAULT_API_PORT;
  const port = Number(value);
  if (!Number.isInteger(port) || port < 1 || port > MAX_PORT) {
    throw new Error(`Biến API_PORT phải là số nguyên từ 1 đến ${MAX_PORT}.`);
  }
  return port;
}

/** Chỉ gồm giao thức, máy, cổng: đúng dạng trình duyệt gửi trong header `Origin`. */
export function readOrigin(value: string | undefined, fallback?: string): string {
  const origin = value?.trim() || fallback;
  if (!origin) throw new Error('Thiếu biến APP_ORIGIN.');
  const url = URL.canParse(origin) ? new URL(origin) : null;
  if (!url || !/^https?:$/.test(url.protocol) || url.origin !== origin) {
    throw new Error('Biến APP_ORIGIN phải có dạng http://<máy>:<cổng> hoặc https://<máy>, không có đường dẫn.');
  }
  return origin;
}

function requireCaFile(value: string | undefined): string {
  // Đường dẫn Windows hay được dán kèm dấu nháy.
  const path = value?.trim().replace(/^(["'])(.*)\1$/, '$2');
  if (!path) throw new Error('Thiếu biến SUPABASE_CA_FILE trong .env.local.');
  return path;
}

export function loadConfig(env: Env): Config {
  const target = env.DB_TARGET;
  if (target !== 'local' && target !== 'supabase') {
    throw new Error('Biến DB_TARGET trong .env.local phải là "local" hoặc "supabase".');
  }
  const apiPort = readPort(env.API_PORT);
  if (target === 'supabase') {
    return {
      target,
      databaseUrl: requireUrl(env, 'SUPABASE_DATABASE_URL'),
      migrationUrl: requireUrl(env, 'SUPABASE_MIGRATION_URL'),
      apiPort,
      appOrigin: readOrigin(env.APP_ORIGIN),
      caFile: requireCaFile(env.SUPABASE_CA_FILE),
    };
  }
  const url = requireUrl(env, 'LOCAL_DATABASE_URL');
  if (!isLocalDatabase(url)) {
    throw new Error('Biến LOCAL_DATABASE_URL phải trỏ tới máy này (127.0.0.1 hoặc localhost).');
  }
  return {
    target,
    databaseUrl: url,
    migrationUrl: url,
    apiPort,
    appOrigin: readOrigin(env.APP_ORIGIN, LOCAL_APP_ORIGIN),
    caFile: null,
  };
}
