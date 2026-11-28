export interface Change {
  id: number;
  name: string;
}

const MAX_CHANGES = 500;
const MAX_NAME_LENGTH = 200;

function toChange(value: unknown): Change | null {
  if (typeof value !== 'object' || value === null) return null;
  const { id, name } = value as Record<string, unknown>;
  if (!Number.isSafeInteger(id) || (id as number) <= 0) return null;
  if (typeof name !== 'string' || name.length > MAX_NAME_LENGTH) return null;
  return { id: id as number, name };
}

/** Kiểm tra thân `POST /write`; chỉ giữ các trường được phép. Sai thì trả `null`. */
export function parseChanges(body: unknown): Change[] | null {
  const list = (body as { changes?: unknown } | null)?.changes;
  if (!Array.isArray(list) || list.length === 0 || list.length > MAX_CHANGES) return null;
  const changes = list.map(toChange);
  return changes.every((change) => change !== null) ? changes : null;
}
