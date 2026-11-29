/** Gọi API feedback (tính năng tạm của giai đoạn beta). Phản hồi được kiểm tra trước khi dùng. */
import { apiFetch } from '../../shared/auth/session';

const TIMEOUT_MS = 15000;

/** Khớp giới hạn của API và database. */
export const MAX_FEEDBACK_CHARS = 20_000;

export interface Feedback {
  content: string;
  /** `null`: chưa lưu lần nào. */
  updatedAt: string | null;
}

const isTime = (value: unknown): value is string | null =>
  value === null || (typeof value === 'string' && !Number.isNaN(Date.parse(value)));

async function readJson(response: Response): Promise<Partial<Feedback>> {
  if (!response.ok) throw new Error(`API trả mã ${response.status}.`);
  return ((await response.json()) ?? {}) as Partial<Feedback>;
}

export async function fetchFeedback(): Promise<Feedback> {
  const { content, updatedAt } = await readJson(
    await apiFetch('/api/feedback', { cache: 'no-store', signal: AbortSignal.timeout(TIMEOUT_MS) }),
  );
  if (typeof content !== 'string' || !isTime(updatedAt)) throw new Error('Phản hồi feedback không hợp lệ.');
  return { content, updatedAt };
}

export async function saveFeedback(content: string): Promise<void> {
  const { updatedAt } = await readJson(
    await apiFetch('/api/feedback', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ content }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    }),
  );
  if (!isTime(updatedAt)) throw new Error('Phản hồi lưu feedback không hợp lệ.');
}
