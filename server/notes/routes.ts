/** Notes. Người dùng lấy từ phiên; folder, note của người khác trả như không tồn tại. */
import { Hono } from 'hono';
import { z } from 'zod';
import { parseDoc } from '../../src/modules/notes/domain/content';
import { isFolderName, isTitle, MAX_BODY_BYTES, MAX_CONTENT_BYTES } from '../../src/modules/notes/domain/types';
import { isId } from '../../src/shared/lib/id';
import type { AuthDeps, AuthEnv } from '../auth/routes';
import { limitBody, notCrossSite, sameOriginJson } from '../http';
import { createFolder, deleteFolder, listFolders, updateFolder } from './folders';
import { createNote, deleteNote, findNote, listNotesJson, moveNote, saveNote } from './notes';

const invalid = { error: 'Dữ liệu gửi lên không hợp lệ.' };
const missing = { error: 'Không tìm thấy.' };
const tooLarge = { error: 'Nội dung quá lớn.' };
const STALE = 'Note đã được sửa ở nơi khác.';
/** `/api/notes/folders` là đường dẫn folder; `root` là gốc Notes ở tham số `folder`. */
const ROOT = 'root';

const id = z.custom<string>(isId);
const folderId = id.nullable();
const name = z.custom<string>(isFolderName);
const newFolder = z.strictObject({ id: id.refine((value) => value !== ROOT), parentId: folderId, name });
const folderPatch = z
  .strictObject({ name: name.optional(), parentId: folderId.optional() })
  .refine((body) => body.name !== undefined || body.parentId !== undefined);
const newNote = z.strictObject({ id: id.refine((value) => value !== 'folders'), folderId });
const movedNote = z.strictObject({ folderId });
const savedNote = z.strictObject({ version: z.int().min(1), title: z.custom<string>(isTitle), content: z.unknown() });

export function noteRoutes({ withDb }: Pick<AuthDeps, 'withDb'>) {
  const routes = new Hono<AuthEnv>();
  const limit = limitBody(MAX_BODY_BYTES);
  const read = <T>(c: { req: { json: () => Promise<unknown> } }, schema: z.ZodType<T>) =>
    c.req
      .json()
      .catch(() => null)
      .then((body) => schema.safeParse(body));

  routes.get('/folders', async (c) => c.json({ folders: await withDb((db) => listFolders(db, c.get('user').id)) }));

  routes.post('/folders', sameOriginJson, limit, async (c) => {
    const body = await read(c, newFolder);
    if (!body.success) return c.json(invalid, 400);
    const result = await withDb((db) => createFolder(db, c.get('user').id, body.data));
    if (result === 'missing') return c.json(missing, 404);
    return c.json({ folder: result.folder }, result.created ? 201 : 200);
  });

  routes.patch('/folders/:id', sameOriginJson, limit, async (c) => {
    const target = c.req.param('id');
    const body = await read(c, folderPatch);
    if (!isId(target) || !body.success) return c.json(invalid, 400);
    const result = await withDb((db) => updateFolder(db, c.get('user').id, target, body.data));
    return result === 'missing' ? c.json(missing, 404) : c.body(null, 204);
  });

  routes.delete('/folders/:id', notCrossSite, async (c) => {
    const target = c.req.param('id');
    if (!isId(target)) return c.json(invalid, 400);
    await withDb((db) => deleteFolder(db, c.get('user').id, target));
    return c.body(null, 204);
  });

  // Đường dẫn note đặt sau `/folders` để `folders` không bị hiểu là mã note.
  routes.get('/', async (c) => {
    const folder = c.req.query('folder');
    if (folder !== ROOT && !isId(folder)) return c.json(invalid, 400);
    const list = await withDb((db) => listNotesJson(db, c.get('user').id, folder === ROOT ? null : folder));
    return c.body(`{"notes":${list}}`, 200, { 'content-type': 'application/json; charset=utf-8' });
  });

  routes.post('/', sameOriginJson, limit, async (c) => {
    const body = await read(c, newNote);
    if (!body.success) return c.json(invalid, 400);
    const result = await withDb((db) => createNote(db, c.get('user').id, body.data.id, body.data.folderId));
    if (result === 'missing') return c.json(missing, 404);
    return c.json({ note: result.note }, result.created ? 201 : 200);
  });

  routes.get('/:id', async (c) => {
    const target = c.req.param('id');
    const note = isId(target) ? await withDb((db) => findNote(db, c.get('user').id, target)) : undefined;
    return note ? c.json({ note }) : c.json(missing, 404);
  });

  routes.put('/:id', sameOriginJson, limit, async (c) => {
    const target = c.req.param('id');
    const body = await read(c, savedNote);
    const content = body.success ? parseDoc(body.data.content) : null;
    if (!isId(target) || !body.success || !content) return c.json(invalid, 400);
    const json = JSON.stringify(content);
    if (new TextEncoder().encode(json).length > MAX_CONTENT_BYTES) return c.json(tooLarge, 413);
    const result = await withDb((db) => saveNote(db, c.get('user').id, target, { ...body.data, content: json }));
    if (result === 'missing') return c.json(missing, 404);
    return result === 'conflict' ? c.json({ error: STALE }, 409) : c.json(result);
  });

  routes.patch('/:id', sameOriginJson, limit, async (c) => {
    const target = c.req.param('id');
    const body = await read(c, movedNote);
    if (!isId(target) || !body.success) return c.json(invalid, 400);
    const result = await withDb((db) => moveNote(db, c.get('user').id, target, body.data.folderId));
    return result === 'missing' ? c.json(missing, 404) : c.body(null, 204);
  });

  routes.delete('/:id', notCrossSite, async (c) => {
    const target = c.req.param('id');
    if (!isId(target)) return c.json(invalid, 400);
    await withDb((db) => deleteNote(db, c.get('user').id, target));
    return c.body(null, 204);
  });

  return routes;
}
