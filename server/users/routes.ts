/** Quản lý user và phân quyền. Chỉ Superadmin; người khác nhận như đường dẫn không tồn tại. */
import { Hono, type Context } from 'hono';
import { z } from 'zod';
import { ROLES } from '../../src/modules/projects/domain/access';
import { isItemId } from '../../src/modules/projects/domain/validate';
import { MODULE_IDS } from '../../src/shared/domain/modules';
import { MAX_USERNAME_CHARS, MIN_USERNAME_CHARS, normalizeUsername, passwordProblem } from '../auth/credentials';
import type { AuthDeps, AuthEnv } from '../auth/routes';
import { limitBody, notCrossSite, sameOriginJson } from '../http';
import { logEvent } from '../log';
import { RuleError } from '../write/errors';
import { addUser, listContainers, listUsers, readAccess, removeUser, setPassword, updateUser, writeAccess } from './store';

const MAX_BODY_BYTES = 70_000;
const MAX_GRANTS = 500;
const invalid = { error: 'Dữ liệu gửi lên không hợp lệ.' };
const BAD_USERNAME = { error: `Tên đăng nhập cần từ ${MIN_USERNAME_CHARS} đến ${MAX_USERNAME_CHARS} ký tự.` };
const SELF_PASSWORD = 'Dùng Đổi mật khẩu cho tài khoản của chính bạn.';

const userInput = z.strictObject({
  username: z
    .string()
    .max(200)
    .transform((raw) => normalizeUsername(raw))
    .pipe(z.string()),
  role: z.enum(ROLES),
  active: z.boolean(),
});
const accessInput = z.strictObject({
  itemIds: z.array(z.string().refine(isItemId)).max(MAX_GRANTS),
  modules: z.array(z.enum(MODULE_IDS)).max(MODULE_IDS.length),
});
const passwordInput = z.strictObject({ password: z.string().min(1).max(200) });
const userId = z.guid();

export function userRoutes({ withDb }: Pick<AuthDeps, 'withDb'>) {
  const routes = new Hono<AuthEnv>();

  routes.use('*', async (c, next) => {
    if (c.get('user').role !== 'superadmin') return c.json({ error: 'Không tìm thấy.' }, 404);
    await next();
  });

  const body = async <T>(c: Context<AuthEnv>, schema: z.ZodType<T>) =>
    schema.safeParse(await c.req.json().catch(() => null));
  const refuse = (c: Context<AuthEnv>, failed: z.ZodError) =>
    c.json(failed.issues.some((issue) => issue.path[0] === 'username') ? BAD_USERNAME : invalid, 400);
  const audit = (c: Context<AuthEnv>, action: string, target: string) =>
    logEvent('users', `${c.get('user').id} ${action} ${target}`);

  routes.get('/', async (c) => c.json({ users: await withDb(listUsers) }));
  routes.get('/containers', async (c) => c.json({ containers: await withDb(listContainers) }));

  routes.post('/', sameOriginJson, limitBody(MAX_BODY_BYTES), async (c) => {
    const input = await body(c, userInput);
    if (!input.success) return refuse(c, input.error);
    const user = await withDb((db) => addUser(db, input.data));
    audit(c, `tạo user (level ${user.role})`, user.id);
    return c.json({ user }, 201);
  });

  routes.patch('/:id', sameOriginJson, limitBody(MAX_BODY_BYTES), async (c) => {
    const id = userId.safeParse(c.req.param('id'));
    const input = await body(c, userInput);
    if (!id.success) return c.json(invalid, 400);
    if (!input.success) return refuse(c, input.error);
    const user = await withDb((db) => updateUser(db, c.get('user').id, id.data, input.data));
    audit(c, `sửa user (level ${user.role}, ${user.active ? 'active' : 'inactive'})`, user.id);
    return c.json({ user });
  });

  routes.delete('/:id', notCrossSite, async (c) => {
    const id = userId.safeParse(c.req.param('id'));
    if (!id.success) return c.json(invalid, 400);
    await withDb((db) => removeUser(db, c.get('user').id, id.data));
    audit(c, 'xóa user', id.data);
    return c.body(null, 204);
  });

  routes.get('/:id/grants', async (c) => {
    const id = userId.safeParse(c.req.param('id'));
    if (!id.success) return c.json(invalid, 400);
    return c.json(await withDb((db) => readAccess(db, id.data)));
  });

  routes.put('/:id/grants', sameOriginJson, limitBody(MAX_BODY_BYTES), async (c) => {
    const id = userId.safeParse(c.req.param('id'));
    const input = await body(c, accessInput);
    if (!id.success || !input.success) return c.json(invalid, 400);
    const { itemIds, modules } = input.data;
    await withDb((db) => writeAccess(db, id.data, itemIds, modules));
    audit(c, `đổi quyền (${itemIds.length} mục, chức năng: ${modules.join(' ') || 'không'}) của`, id.data);
    return c.body(null, 204);
  });

  routes.post('/:id/password', sameOriginJson, limitBody(MAX_BODY_BYTES), async (c) => {
    const id = userId.safeParse(c.req.param('id'));
    const input = await body(c, passwordInput);
    if (!id.success || !input.success) return c.json(invalid, 400);
    if (id.data === c.get('user').id) throw new RuleError(SELF_PASSWORD);
    const problem = passwordProblem(input.data.password);
    if (problem) throw new RuleError(problem);
    await withDb((db) => setPassword(db, id.data, input.data.password));
    audit(c, 'đặt mật khẩu cho', id.data);
    return c.body(null, 204);
  });

  return routes;
}
