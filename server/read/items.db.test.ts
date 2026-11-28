import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createSeed } from '../../src/modules/projects/domain/seed';
import { isItems } from '../../src/modules/projects/domain/validate';
import type { Item } from '../../src/modules/projects/domain/types';
import { createApp } from '../app';
import { createDb } from '../db/client';
import { requireTestDatabaseUrl } from '../db/guard';
import { runMigrations } from '../db/migrate';
import { seedDatabase } from '../db/seed';

const connection = createDb(requireTestDatabaseUrl(process.env));
const app = createApp({ target: 'local', withDb: (run) => run(connection.db) });
const seed = createSeed();

beforeAll(async () => {
  await runMigrations(connection.db);
  await seedDatabase(connection.db, seed, { reset: true });
});
afterAll(() => connection.close());

describe('GET /api/items', () => {
  it('trả đúng dữ liệu đã nạp, đúng thứ tự', async () => {
    const response = await app.request('/api/items');
    expect(response.status).toBe(200);
    expect(response.headers.get('content-type')).toContain('application/json');
    expect(response.headers.get('cache-control')).toBe('no-store');
    const { items } = (await response.json()) as { items: Item[] };
    const byId = Object.fromEntries(items.map((item) => [item.id, item]));
    expect(isItems(byId)).toBe(true);
    // toStrictEqual: trường tùy chọn không có thì phải vắng hẳn.
    expect(byId).toStrictEqual(seed);
    expect(items.map((item) => item.id)).toEqual(Object.keys(seed));
  });

  it('database trống thì trả danh sách rỗng', async () => {
    await connection.sql`delete from items`;
    expect(await (await app.request('/api/items')).json()).toEqual({ items: [] });
    await seedDatabase(connection.db, seed, { reset: true });
  });

  it('health báo ổn và đích đang dùng', async () => {
    expect(await (await app.request('/api/health')).json()).toEqual({ ok: true, target: 'local' });
  });
});
