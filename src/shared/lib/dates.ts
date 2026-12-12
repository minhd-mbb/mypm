/** Ngày dạng chuỗi YYYY-MM-DD, tính toán theo UTC để không lệch múi giờ. */
const DAY_MS = 86_400_000;

export const toDayNumber = (iso: string) => Date.parse(`${iso}T00:00:00Z`) / DAY_MS;
export const fromDayNumber = (n: number) => new Date(n * DAY_MS).toISOString().slice(0, 10);
export const addDays = (iso: string, n: number) => fromDayNumber(toDayNumber(iso) + n);
export const diffDays = (from: string, to: string) => toDayNumber(to) - toDayNumber(from);
/** Số ngày lịch, tính cả hai đầu. */
export const duration = (start: string, end: string) => diffDays(start, end) + 1;
/** Số ngày của một mục; `null` khi thiếu một trong hai ngày. */
export const dayCount = (start: string | undefined, end: string | undefined): number | null =>
  start && end ? duration(start, end) : null;
/** 0 = Chủ nhật. */
export const weekday = (iso: string) => new Date(`${iso}T00:00:00Z`).getUTCDay();

/** YYYY-MM-DD của một thời điểm theo giờ máy. */
export const isoOfLocalDate = (d: Date) => {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};

export const todayIso = () => isoOfLocalDate(new Date());

/** Ngày chưa đặt hiện "—". */
export const formatDate = (iso: string | undefined) =>
  iso ? `${iso.slice(8, 10)}/${iso.slice(5, 7)}/${iso.slice(0, 4)}` : '—';
export const formatShort = (iso: string | undefined) => (iso ? `${iso.slice(8, 10)}/${iso.slice(5, 7)}` : '—');

/** 0 giờ của ngày `today` (YYYY-MM-DD) theo giờ máy, dạng ISO UTC để gửi cho API. */
export const localDayStartIso = (today: string): string => new Date(`${today}T00:00:00`).toISOString();

const pad2 = (n: number) => String(n).padStart(2, '0');
/** `dd/MM/yyyy HH:mm` theo giờ máy, từ một giờ ISO. */
export const formatDateTime = (iso: string): string => {
  const d = new Date(iso);
  return `${pad2(d.getDate())}/${pad2(d.getMonth() + 1)}/${d.getFullYear()} ${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
};
