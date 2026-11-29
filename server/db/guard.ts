/** Lệnh nào được chạy trên database nào. */
import { isLocalDatabase, type Config } from '../config';

export type Action = 'serve' | 'check' | 'migrate' | 'seed' | 'reset' | 'rollback' | 'user';
export type Permission = 'allow' | 'confirm' | 'forbid';

/** Chữ phải gõ để cho phép ghi vào database production. */
const CONFIRM_WORD = 'supabase';

/** Quyền trên Supabase. `reset`, `rollback` xóa dữ liệu nên không có đường nào chạy được. */
const ON_SUPABASE: Record<Action, Permission> = {
  serve: 'allow',
  check: 'allow',
  migrate: 'confirm',
  seed: 'confirm',
  user: 'confirm',
  reset: 'forbid',
  rollback: 'forbid',
};

export function permission(config: Config, action: Action): Permission {
  if (config.target === 'supabase') return ON_SUPABASE[action];
  const local = isLocalDatabase(config.databaseUrl) && isLocalDatabase(config.migrationUrl);
  return local ? 'allow' : 'forbid';
}

/** Ném lỗi nếu không được chạy. `ask` phải lỗi khi không hỏi được người dùng. */
export async function authorize(
  config: Config,
  action: Action,
  ask: (question: string) => Promise<string>,
): Promise<void> {
  const verdict = permission(config, action);
  if (verdict === 'forbid') {
    throw new Error(
      config.target === 'supabase'
        ? 'Lệnh này bị cấm với database Supabase vì xóa dữ liệu.'
        : 'Lệnh bị cấm: với DB_TARGET=local, chuỗi kết nối phải trỏ tới máy này.',
    );
  }
  if (verdict === 'confirm') {
    const answer = await ask(
      `Bạn sắp ghi vào database Supabase (production). Gõ ${CONFIRM_WORD} để tiếp tục: `,
    );
    if (answer.trim() !== CONFIRM_WORD) throw new Error('Không xác nhận nên đã dừng, chưa ghi gì.');
  }
}

/** Test xóa và tạo lại bảng, nên chỉ nhận database local có tên kết thúc bằng `_test`. */
export function requireTestDatabaseUrl(env: Record<string, string | undefined>): string {
  const value = env.TEST_DATABASE_URL?.trim() ?? '';
  if (!isLocalDatabase(value) || !new URL(value).pathname.endsWith('_test')) {
    throw new Error('Biến TEST_DATABASE_URL phải trỏ tới database trên máy này có tên kết thúc bằng _test.');
  }
  return value;
}
