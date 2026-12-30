/** Gọi API Free mindmap. Phản hồi là dữ liệu không tin cậy nên được kiểm tra trước khi dùng. */
import { apiFetch, rejectForbidden } from '../../../shared/auth/session';
import { isId } from '../../../shared/lib/id';
import { isName, parseNodes, type MindNode } from '../domain/doc';

const TIMEOUT_MS = 15000;
/** Trình duyệt chỉ cho gửi tiếp khi đóng trang với thân dưới 64 KB. */
const KEEPALIVE_MAX_BYTES = 60000;

export interface MapSummary {
  id: string;
  name: string;
  updatedAt: string;
}
export interface MapDoc {
  name: string;
  nodes: MindNode[];
  version: number;
}

/** Bản trên server đã khác hoặc không còn: gửi lại cũng không được. */
export class Conflict extends Error {}
export class NotFound extends Error {}
/** Vượt giới hạn dung lượng một bản vẽ. */
export class TooLarge extends Error {}

const bad = () => new Error('Phản hồi mindmap không hợp lệ.');

async function call(method: string, path: string, body?: unknown, keepalive = false): Promise<Response> {
  const text = body === undefined ? undefined : JSON.stringify(body);
  const response = await apiFetch(`/api/mindmaps${path}`, {
    method,
    ...(text === undefined ? {} : { body: text, headers: { 'content-type': 'application/json' } }),
    keepalive: keepalive && new TextEncoder().encode(text).length <= KEEPALIVE_MAX_BYTES,
    cache: 'no-store',
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (response.status === 404) throw new NotFound('Bản vẽ không còn tồn tại.');
  await rejectForbidden(response);
  if (response.status === 409) {
    const { error } = (await response.json()) as { error?: unknown };
    throw new Conflict(typeof error === 'string' ? error : 'Không lưu được.');
  }
  if (response.status === 413) throw new TooLarge('Bản vẽ quá lớn nên không lưu được. Rút ngắn ghi chú hoặc xóa bớt node.');
  if (!response.ok) throw new Error(`API trả mã ${response.status}.`);
  return response;
}

function readDoc(value: unknown): MapDoc {
  const { name, nodes, version } = (value ?? {}) as Partial<Record<keyof MapDoc, unknown>>;
  const parsed = parseNodes(nodes);
  if (!isName(name) || !parsed || !Number.isSafeInteger(version)) throw bad();
  return { name, nodes: parsed, version: version as number };
}

export async function fetchMaps(): Promise<MapSummary[]> {
  const { maps } = (await (await call('GET', '')).json()) as { maps?: unknown };
  const valid = (map: unknown) => {
    const { id, name, updatedAt } = (map ?? {}) as Partial<MapSummary>;
    return isId(id) && isName(name) && typeof updatedAt === 'string';
  };
  if (!Array.isArray(maps) || !maps.every(valid)) throw bad();
  return maps as MapSummary[];
}

export const fetchMap = async (id: string): Promise<MapDoc> =>
  readDoc(((await (await call('GET', `/${id}`)).json()) as { map?: unknown }).map);

export const createMap = async (id: string, name: string): Promise<MapDoc> =>
  readDoc(((await (await call('POST', '', { id, name })).json()) as { map?: unknown }).map);

export async function saveMap(id: string, doc: MapDoc, keepalive: boolean): Promise<number> {
  const { version } = (await (await call('PUT', `/${id}`, doc, keepalive)).json()) as { version?: unknown };
  if (!Number.isSafeInteger(version)) throw bad();
  return version as number;
}

export const deleteMap = async (id: string): Promise<void> => void (await call('DELETE', `/${id}`));
