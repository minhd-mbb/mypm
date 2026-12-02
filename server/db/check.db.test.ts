import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createSeed } from '../../src/modules/projects/domain/seed';
import { inspect, LOG_RULES, readOnly } from './check';
import { createDb } from './client';
import { requireTestDatabaseUrl } from './guard';
import { runMigrations } from './migrate';
import { seedDatabase } from './seed';

const connection = createDb(requireTestDatabaseUrl(process.env));
const { db, sql } = connection;

beforeAll(async () => {
  await runMigrations(db);
  await seedDatabase(db, createSeed(), { reset: true });
  await sql`truncate auth_app.users, auth_app.sessions, auth_app.login_attempts, auth_app.feedback cascade`;
});
afterAll(() => connection.close());

describe('inspect', () => {
  it('báo phiên bản, bảng, số mục, số tài khoản và thiết lập log', async () => {
    const report = await inspect(sql);
    expect(report.version).toMatch(/^\d+/);
    expect(report.tables).toEqual(
      expect.arrayContaining(['public.items', 'public.retired_codes', 'auth_app.users']),
    );
    expect(report.items).toBe(318);
    expect(report.users).toBe(0);
    expect(report.apiRoles).toEqual([]);
    expect(Object.keys(report.logs)).toEqual(LOG_RULES.map((rule) => rule.name));
    expect(report.logs.log_statement).not.toBeNull();
  });

  it('phát hiện quyền trên bảng và sequence của role được hỏi', async () => {
    const [{ me }] = await sql`select current_user as me`;
    const { apiRoles } = await inspect(sql, [me as string, 'role-khong-co']);
    expect(apiRoles).toEqual(
      expect.arrayContaining([
        `${me} → public.items`,
        `${me} → public.items_uid_seq`,
        `${me} → auth_app.users`,
      ]),
    );
  });

  it('chạy trong transaction chỉ đọc: lệnh ghi bị từ chối', async () => {
    await expect(readOnly(sql, (tx) => tx`delete from items`)).rejects.toMatchObject({ code: '25006' });
    expect((await sql`select count(*)::int as n from items`)[0].n).toBe(318);
  });
});
