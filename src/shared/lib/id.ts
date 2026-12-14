/** Mã chuỗi ngẫu nhiên, dùng được trong URL; API kiểm tra trùng. */
export const newId = (): string =>
  `n-${Array.from(crypto.getRandomValues(new Uint8Array(12)), (b) => b.toString(16).padStart(2, '0')).join('')}`;

/** Mã hợp lệ ở URL và database. */
export const isId = (value: unknown): value is string => typeof value === 'string' && /^[a-z0-9][a-z0-9-]{0,63}$/.test(value);
