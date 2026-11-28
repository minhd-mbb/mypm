/** Số dòng của một "Project" trong bảng thử, gần bằng một Project của dữ liệu mẫu. */
export const CHUNK_ROWS = 80;
const CHUNKS = 4;

/** Khoảng `id` của Project thứ `n` (0 đến 3); tham số sai thì trả `null`. */
export function chunkRange(project: string | undefined): [number, number] | null {
  if (!project || !/^\d$/.test(project) || Number(project) >= CHUNKS) return null;
  const first = Number(project) * CHUNK_ROWS + 1;
  return [first, first + CHUNK_ROWS - 1];
}
