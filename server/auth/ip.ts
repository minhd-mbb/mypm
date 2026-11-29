/** Khóa dùng để đếm lần đăng nhập theo địa chỉ. */
const MAX_KEY_LENGTH = 64;
const MAPPED_V4 = /^::ffff:(\d{1,3}(?:\.\d{1,3}){3})$/i;

/** IPv6 đếm theo dải /64, vì một máy thường được cấp cả dải. */
export function ipKey(raw: string): string {
  const address = raw.trim().split('%')[0];
  const mapped = MAPPED_V4.exec(address);
  if (mapped) return mapped[1];
  if (!address.includes(':')) return address.slice(0, MAX_KEY_LENGTH);
  const [head, tail] = address.split('::');
  const left = head ? head.split(':') : [];
  const right = tail ? tail.split(':') : [];
  const zeros = tail === undefined ? [] : Array<string>(Math.max(0, 8 - left.length - right.length)).fill('0');
  const prefix = [...left, ...zeros, ...right].slice(0, 4).map((group) => Number.parseInt(group, 16));
  if (prefix.length < 4 || prefix.some(Number.isNaN)) return address.slice(0, MAX_KEY_LENGTH);
  return `${prefix.map((group) => group.toString(16)).join(':')}::/64`;
}
