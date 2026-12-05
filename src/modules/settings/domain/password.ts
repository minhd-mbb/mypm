/** Mật khẩu ngẫu nhiên Superadmin cấp cho user. */

/** Chữ và số, bỏ ký tự dễ nhầm khi chép tay: 0 O o 1 l I. */
export const PASSWORD_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789';
const LENGTH = 8;
/** Bỏ các byte ở cuối dải để mọi ký tự có cùng xác suất. */
const LIMIT = 256 - (256 % PASSWORD_ALPHABET.length);

export function randomPassword(): string {
  let password = '';
  while (password.length < LENGTH) {
    for (const byte of crypto.getRandomValues(new Uint8Array(LENGTH))) {
      if (byte < LIMIT && password.length < LENGTH) password += PASSWORD_ALPHABET[byte % PASSWORD_ALPHABET.length];
    }
  }
  return password;
}
