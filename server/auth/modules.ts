/** Chốt chặn theo chức năng: một bảng duy nhất trả lời đường API nào cần chức năng nào. */
import type { MiddlewareHandler } from 'hono';
import type { ModuleId } from '../../src/shared/domain/modules';
import type { AuthEnv } from './routes';

const MODULE_OFF = 'Bạn không được dùng chức năng này.';

/** Chức năng mở được đường này (cần ít nhất một); `null`: đường không thuộc chức năng nào. */
export function modulesFor(method: string, path: string): readonly ModuleId[] | null {
  const [, , area] = path.split('/');
  switch (area) {
    case 'mindmaps':
      return ['mindmaps'];
    case 'notes':
      return ['notes'];
    case 'items':
      // Báo cáo dựng từ cùng danh sách công việc nên đọc được, không ghi được.
      return method === 'GET' || method === 'HEAD' ? ['projects', 'reports'] : ['projects'];
    case 'changes':
    case 'recurring':
    case 'today':
      return ['projects'];
    case 'checkins':
      return path === '/api/checkins/range' ? ['reports'] : ['projects'];
    default:
      return null;
  }
}

/** Đặt sau `requireUser`. Đường không thuộc chức năng nào đi tiếp: chúng có chốt riêng. */
export const requireModule: MiddlewareHandler<AuthEnv> = async (c, next) => {
  const needed = modulesFor(c.req.method, c.req.path);
  // Thiếu người dùng ở đường cần chức năng là lỗi lập trình: từ chối, không cho qua.
  if (needed && !needed.some((id) => c.get('user')?.modules.includes(id))) return c.json({ error: MODULE_OFF }, 403);
  await next();
};
