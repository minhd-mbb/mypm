/** Ngày dạng chuỗi YYYY-MM-DD, tính toán theo UTC để không lệch múi giờ. */
const DAY_MS = 86_400_000;

export const toDayNumber = (iso: string) => Date.parse(`${iso}T00:00:00Z`) / DAY_MS;
export const fromDayNumber = (n: number) => new Date(n * DAY_MS).toISOString().slice(0, 10);
export const addDays = (iso: string, n: number) => fromDayNumber(toDayNumber(iso) + n);
export const diffDays = (from: string, to: string) => toDayNumber(to) - toDayNumber(from);
/** Số ngày lịch, tính cả hai đầu. */
export const duration = (start: string, end: string) => diffDays(start, end) + 1;
/** 0 = Chủ nhật. */
export const weekday = (iso: string) => new Date(`${iso}T00:00:00Z`).getUTCDay();

export const todayIso = () => {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};

export const formatDate = (iso: string) => `${iso.slice(8, 10)}/${iso.slice(5, 7)}/${iso.slice(0, 4)}`;
export const formatShort = (iso: string) => `${iso.slice(8, 10)}/${iso.slice(5, 7)}`;
