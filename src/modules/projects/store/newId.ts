/** Mã chuỗi ngẫu nhiên cho mục mới, dùng được trong URL; API kiểm tra trùng. */
export const newId = (): string =>
  `n-${Array.from(crypto.getRandomValues(new Uint8Array(12)), (b) => b.toString(16).padStart(2, '0')).join('')}`;
