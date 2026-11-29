/** Địa chỉ quay lại sau đăng nhập: chỉ đường dẫn nội bộ của một module đã biết. */
const UNSAFE = /[\\\u0000-\u001f\u007f]/;

export function safeNext(raw: string | null, moduleIds: string[]): string {
  if (!raw || !raw.startsWith('/') || raw.startsWith('//') || UNSAFE.test(raw)) return '/';
  const [first] = raw.slice(1).split(/[/?#]/);
  return moduleIds.includes(first) ? raw : '/';
}
