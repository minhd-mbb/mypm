/** Quy tắc tên đăng nhập và mật khẩu. */
export const MIN_PASSWORD_CHARS = 12;
/** Giới hạn của bcrypt: phần sau byte thứ 72 bị bỏ qua. */
export const MAX_PASSWORD_BYTES = 72;
export const MIN_USERNAME_CHARS = 3;
export const MAX_USERNAME_CHARS = 64;

/** PostgreSQL không nhận ký tự NUL trong chữ. */
const NUL = '\u0000';

/** Tên đăng nhập ở dạng lưu trong database; `null` nếu không hợp lệ. */
export function normalizeUsername(raw: string): string | null {
  const name = raw.trim().toLowerCase();
  const length = [...name].length;
  return length >= MIN_USERNAME_CHARS && length <= MAX_USERNAME_CHARS && !name.includes(NUL) ? name : null;
}

/** Mật khẩu đưa được vào bcrypt mà không bị cắt. */
export const fitsBcrypt = (password: string): boolean =>
  !password.includes(NUL) && new TextEncoder().encode(password).length <= MAX_PASSWORD_BYTES;

/** Lý do không dùng được mật khẩu mới; `null` khi dùng được. */
export function passwordProblem(password: string): string | null {
  if ([...password].length < MIN_PASSWORD_CHARS) return `Mật khẩu cần ít nhất ${MIN_PASSWORD_CHARS} ký tự.`;
  if (!fitsBcrypt(password)) {
    return `Mật khẩu dài quá ${MAX_PASSWORD_BYTES} byte (khoảng ${MAX_PASSWORD_BYTES} ký tự không dấu) hoặc có ký tự không dùng được.`;
  }
  return null;
}
