/**
 * Ghi lỗi để gỡ lỗi mà không lộ bí mật. Lỗi database mang theo câu lệnh và tham số (có thể là mật
 * khẩu), nên chỉ ghi mã và tên lỗi.
 */
const CONNECTION = /postgres(ql)?:\/\/\S+/gi;
/** Tên máy chủ Supabase chứa mã dự án. */
const SUPABASE_HOST = /[\w.-]+\.supabase\.(com|co)/gi;

interface Failure {
  name?: string;
  message?: string;
  code?: string;
  query?: unknown;
  cause?: { code?: string };
}

export function errorText(error: unknown): string {
  const { name, message, code, query, cause } = (error ?? {}) as Failure;
  const tag = cause?.code ?? code ?? name ?? 'Error';
  if (query !== undefined || cause?.code !== undefined || name === 'PostgresError') {
    return `${tag} ${name ?? 'Error'} (lỗi database, không ghi chi tiết)`;
  }
  const reason = String(message ?? error).replace(CONNECTION, '[chuỗi kết nối]').replace(SUPABASE_HOST, '[máy chủ]');
  return `${tag}: ${reason}`;
}

export function logError(where: string, error: unknown): void {
  console.error(where, errorText(error));
}

/** Sự kiện bảo mật (ai làm gì). Không đưa mật khẩu, mã xác nhận hay token vào `message`. */
export function logEvent(where: string, message: string): void {
  console.log(where, message);
}
