/** Gọi API Notes. Phản hồi là dữ liệu không tin cậy nên được kiểm tra trước khi dùng. */
import { apiFetch, rejectForbidden } from '../../../shared/auth/session';
import { isId } from '../../../shared/lib/id';
import { parseDoc } from '../domain/content';
import { parseFolders } from '../domain/folders';
import { isTitle, type Folder, type NoteDoc, type NoteSummary } from '../domain/types';

const TIMEOUT_MS = 15000;
/** Trình duyệt chỉ cho gửi tiếp khi đóng trang với thân dưới 64 KB. */
const KEEPALIVE_MAX_BYTES = 60000;

/** Bị từ chối theo quy tắc, hoặc bản trên server đã khác: gửi lại cũng không được. */
export class Conflict extends Error {}
export class NotFound extends Error {}
/** Nội dung vượt giới hạn dung lượng một note. */
export class TooLarge extends Error {}

const bad = () => new Error('Phản hồi Notes không hợp lệ.');

async function call(method: string, path: string, body?: unknown, keepalive = false): Promise<Response> {
  const text = body === undefined ? undefined : JSON.stringify(body);
  const response = await apiFetch(`/api/notes${path}`, {
    method,
    ...(text === undefined ? {} : { body: text, headers: { 'content-type': 'application/json' } }),
    keepalive: keepalive && new TextEncoder().encode(text).length <= KEEPALIVE_MAX_BYTES,
    cache: 'no-store',
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (response.status === 404) throw new NotFound('Note hoặc folder không còn tồn tại.');
  await rejectForbidden(response);
  if (response.status === 409) {
    const { error } = (await response.json()) as { error?: unknown };
    throw new Conflict(typeof error === 'string' ? error : 'Không lưu được.');
  }
  if (response.status === 413) throw new TooLarge('Note quá lớn nên không lưu được. Rút bớt nội dung rồi thử lại.');
  if (!response.ok) throw new Error(`API trả mã ${response.status}.`);
  return response;
}

const json = async <T>(response: Response) => (await response.json()) as T;

function readDoc(value: unknown): NoteDoc {
  const { title, content, folderId, version } = (value ?? {}) as Partial<Record<keyof NoteDoc, unknown>>;
  const doc = parseDoc(content);
  if (!isTitle(title) || !doc || !(folderId === null || isId(folderId)) || !Number.isSafeInteger(version)) throw bad();
  return { title, content: doc, folderId, version: version as number };
}

export async function fetchFolders(): Promise<Folder[]> {
  const folders = parseFolders((await json<{ folders?: unknown }>(await call('GET', '/folders'))).folders);
  if (!folders) throw bad();
  return folders;
}

export const createFolder = async (id: string, parentId: string | null, name: string): Promise<void> =>
  void (await call('POST', '/folders', { id, parentId, name }));
export const updateFolder = async (id: string, patch: { name?: string; parentId?: string | null }): Promise<void> =>
  void (await call('PATCH', `/folders/${id}`, patch));
export const deleteFolder = async (id: string): Promise<void> => void (await call('DELETE', `/folders/${id}`));

export async function fetchNotes(folderId: string | null): Promise<NoteSummary[]> {
  const { notes } = await json<{ notes?: unknown }>(await call('GET', `?folder=${folderId ?? 'root'}`));
  const valid = (note: unknown) => {
    const { id, title, updatedAt } = (note ?? {}) as Partial<NoteSummary>;
    return isId(id) && isTitle(title) && typeof updatedAt === 'string';
  };
  if (!Array.isArray(notes) || !notes.every(valid)) throw bad();
  return notes as NoteSummary[];
}

export const fetchNote = async (id: string): Promise<NoteDoc> =>
  readDoc((await json<{ note?: unknown }>(await call('GET', `/${id}`))).note);

export const createNote = async (id: string, folderId: string | null): Promise<NoteDoc> =>
  readDoc((await json<{ note?: unknown }>(await call('POST', '', { id, folderId }))).note);

export async function saveNote(id: string, { version, title, content }: NoteDoc, keepalive: boolean): Promise<number> {
  const saved = await json<{ version?: unknown }>(await call('PUT', `/${id}`, { version, title, content }, keepalive));
  if (!Number.isSafeInteger(saved.version)) throw bad();
  return saved.version as number;
}

export const moveNote = async (id: string, folderId: string | null): Promise<void> => void (await call('PATCH', `/${id}`, { folderId }));
export const deleteNote = async (id: string): Promise<void> => void (await call('DELETE', `/${id}`));
