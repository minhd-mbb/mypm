/** Khảo sát database mà không ghi gì (`npm run db:check`), và kiểm thiết lập log trước khi đặt mật khẩu. */
import type { TransactionSql } from 'postgres';
import type { SqlClient } from './client';

interface LogRule {
  name: string;
  /** Giá trị đạt. */
  allowed: string[];
  /** Thiết lập của phần mở rộng: máy chủ không có thì bỏ qua. */
  optional?: boolean;
}

/** Theo đặc tả đăng nhập, mục 11: log không được ghi giá trị tham số (có mật khẩu). */
export const LOG_RULES: LogRule[] = [
  { name: 'log_statement', allowed: ['none', 'ddl'] },
  { name: 'log_min_duration_statement', allowed: ['-1'] },
  { name: 'log_min_duration_sample', allowed: ['-1'] },
  { name: 'log_transaction_sample_rate', allowed: ['0'] },
  { name: 'log_parameter_max_length_on_error', allowed: ['0'] },
  { name: 'pgaudit.log', allowed: ['none'], optional: true },
  { name: 'auto_explain.log_min_duration', allowed: ['-1'], optional: true },
];

export type LogSettings = Record<string, string | null>;

/** Mỗi dòng là một thiết lập chưa đạt; không đọc được cũng là chưa đạt. */
export function logProblems(settings: LogSettings): string[] {
  return LOG_RULES.flatMap(({ name, allowed, optional }) => {
    const value = settings[name] ?? null;
    if (optional && (value === null || value === '')) return [];
    if (value !== null && allowed.includes(value)) return [];
    return [`${name} = ${value ?? '(không đọc được)'}, cần ${allowed.join(' hoặc ')}`];
  });
}

/** Chạy trong transaction chỉ đọc: database từ chối mọi lệnh ghi. */
export function readOnly<T>(sql: SqlClient, run: (tx: TransactionSql) => Promise<T>): Promise<T> {
  return sql.begin('read only', run) as Promise<T>;
}

async function logSettingsIn(tx: TransactionSql): Promise<LogSettings> {
  const settings: LogSettings = {};
  for (const { name } of LOG_RULES) {
    const [row] = await tx`select current_setting(${name}, true) as value`;
    settings[name] = (row.value as string | null) ?? null;
  }
  return settings;
}

/** Thiết lập log của đúng kết nối đang dùng (có thể đặt riêng theo role). */
export const readLogSettings = (sql: SqlClient): Promise<LogSettings> => readOnly(sql, logSettingsIn);

export interface Report {
  version: string;
  tables: string[];
  /** `null`: chưa có bảng. */
  items: number | null;
  users: number | null;
  /** Quyền của role dùng cho API công khai trên bảng, view, sequence, dạng `role → tên`. */
  apiRoles: string[];
  logs: LogSettings;
}

/** Role mà Data API của Supabase dùng cho người gọi bên ngoài. */
const API_ROLES = ['anon', 'authenticated'];

export function inspect(sql: SqlClient, roles: string[] = API_ROLES): Promise<Report> {
  return readOnly(sql, async (tx) => {
    const [{ version }] = await tx`select current_setting('server_version') as version`;
    const found = await tx`
      select schemaname || '.' || tablename as name from pg_tables
      where schemaname in ('public', 'auth_app', 'drizzle') order by 1`;
    const tables = found.map((row) => row.name as string);
    const count = async (table: 'public.items' | 'auth_app.users') =>
      tables.includes(table) ? ((await tx`select count(*)::int as n from ${tx(table)}`)[0].n as number) : null;
    // Mọi quan hệ trong hai schema của ứng dụng, để bảng thêm sau này không bị bỏ sót.
    const granted = await tx`
      select r.rolname || ' → ' || n.nspname || '.' || c.relname as grant
      from pg_roles r
      cross join pg_class c
      join pg_namespace n on n.oid = c.relnamespace
      where r.rolname in ${tx(roles)}
        and n.nspname in ('public', 'auth_app')
        and case
          when c.relkind = 'S' then has_sequence_privilege(r.oid, c.oid, 'usage,select,update')
          when c.relkind in ('r', 'p', 'v', 'm', 'f')
            then has_table_privilege(r.oid, c.oid, 'select,insert,update,delete,truncate,references,trigger')
          else false
        end
      order by 1`;
    return {
      version: version as string,
      tables,
      items: await count('public.items'),
      users: await count('auth_app.users'),
      apiRoles: granted.map((row) => row.grant as string),
      logs: await logSettingsIn(tx),
    };
  });
}
