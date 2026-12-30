/** Gọi API việc lặp lại. Phản hồi là dữ liệu không tin cậy nên được kiểm tra trước khi dùng. */
import { apiFetch } from '../../../shared/auth/session';
import { isRecurringTask, type RecurringTask } from '../domain/recurrence';
import { isDate, isItemId } from '../domain/validate';
import { Rejected } from './api';
import { REQUEST_TIMEOUT_MS } from './policy';

const timeout = () => AbortSignal.timeout(REQUEST_TIMEOUT_MS);

/** Lý do API từ chối (409, 403) thì ném `Rejected`; lỗi khác ném lỗi thường. */
async function check(response: Response): Promise<Response> {
  if (response.status === 409 || response.status === 403) {
    const { error } = (await response.json()) as { error?: unknown };
    if (typeof error === 'string') throw new Rejected(error);
  }
  if (!response.ok) throw new Error(`API trả mã ${response.status}.`);
  return response;
}

const json = { 'content-type': 'application/json' };

const isMarks = (value: unknown): value is Record<string, string[]> =>
  typeof value === 'object' &&
  value !== null &&
  !Array.isArray(value) &&
  Object.entries(value).every(([id, days]) => isItemId(id) && Array.isArray(days) && days.every(isDate));

/** Mọi việc và các dấu có ngày trong khoảng [from, to]. */
export async function fetchRecurring(
  from: string,
  to: string,
): Promise<{ tasks: RecurringTask[]; marks: Record<string, string[]> }> {
  const response = await check(await apiFetch(`/api/recurring?from=${from}&to=${to}`, { cache: 'no-store', signal: timeout() }));
  const { tasks, marks } = (await response.json()) as { tasks?: unknown; marks?: unknown };
  if (!Array.isArray(tasks) || !tasks.every(isRecurringTask) || !isMarks(marks)) {
    throw new Error('Phản hồi việc lặp lại không hợp lệ.');
  }
  return { tasks, marks };
}

async function readTask(response: Response): Promise<RecurringTask> {
  const { task } = (await response.json()) as { task?: unknown };
  if (!isRecurringTask(task)) throw new Error('Phản hồi việc lặp lại không hợp lệ.');
  return task;
}

export async function createRecurring(task: RecurringTask): Promise<RecurringTask> {
  const request = { method: 'POST', headers: json, body: JSON.stringify(task), signal: timeout() };
  return readTask(await check(await apiFetch('/api/recurring', request)));
}

export async function updateRecurring(id: string, fields: Partial<Omit<RecurringTask, 'id'>>): Promise<RecurringTask> {
  // Việc cũ chưa gán: API không nhận mục rỗng, nên không gửi trường này.
  const { itemId, ...rest } = fields;
  const body = JSON.stringify(itemId ? fields : rest);
  const request = { method: 'PATCH', headers: json, body, signal: timeout() };
  return readTask(await check(await apiFetch(`/api/recurring/${id}`, request)));
}

export async function deleteRecurring(id: string): Promise<void> {
  await check(await apiFetch(`/api/recurring/${id}`, { method: 'DELETE', signal: timeout() }));
}

export async function markOccurrence(id: string, date: string): Promise<void> {
  await check(await apiFetch(`/api/recurring/${id}/marks/${date}`, { method: 'PUT', signal: timeout() }));
}

export async function unmarkOccurrence(id: string, date: string): Promise<void> {
  await check(await apiFetch(`/api/recurring/${id}/marks/${date}`, { method: 'DELETE', signal: timeout() }));
}
