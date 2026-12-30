import { describe, expect, it } from 'vitest';
import { createApp } from '../app';
import { modulesFor } from './modules';

describe('đường API cần chức năng nào', () => {
  it.each([
    ['GET', '/api/mindmaps', ['mindmaps']],
    ['PUT', '/api/mindmaps/abc', ['mindmaps']],
    ['GET', '/api/notes/folders', ['notes']],
    ['DELETE', '/api/notes/abc', ['notes']],
    ['GET', '/api/items', ['projects', 'reports']],
    ['HEAD', '/api/items', ['projects', 'reports']],
    ['POST', '/api/items', ['projects']],
    ['POST', '/api/items/batch', ['projects']],
    ['POST', '/api/changes', ['projects']],
    ['GET', '/api/recurring', ['projects']],
    ['PUT', '/api/today/order', ['projects']],
    ['GET', '/api/checkins/range', ['reports']],
    ['GET', '/api/checkins', ['projects']],
    ['GET', '/api/checkins/today', ['projects']],
    ['POST', '/api/checkins', ['projects']],
    ['DELETE', '/api/checkins/1', ['projects']],
  ])('%s %s', (method, path, expected) => {
    expect(modulesFor(method, path)).toEqual(expected);
  });

  it.each(['/api/auth/me', '/api/auth/login', '/api/users', '/api/holidays', '/api/feedback', '/api/health'])(
    '%s không thuộc chức năng nào',
    (path) => expect(modulesFor('GET', path)).toBeNull(),
  );
});

describe('mọi đường API đã đăng ký', () => {
  /** Cố ý để mở: các đường này có chốt riêng hoặc dùng chung cho mọi người. */
  const OPEN = ['auth', 'feedback', 'users', 'holidays', 'health'];

  it('hoặc thuộc một chức năng, hoặc nằm trong danh sách để mở', () => {
    const app = createApp({ target: 'local', origin: '', clientIp: () => '', withDb: () => Promise.reject(new Error('không dùng')) });
    const routes = app.routes.filter((route) => !route.path.endsWith('*'));
    expect(routes.length).toBeGreaterThan(20);
    // Đường mới của một chức năng mà quên thêm vào bảng thì test này đỏ.
    const ungated = routes.filter((route) => !modulesFor(route.method, route.path) && !OPEN.includes(route.path.split('/')[2]));
    expect(ungated.map((route) => `${route.method} ${route.path}`)).toEqual([]);
  });
});
