/** Lệnh database: `npm run db:check`, `db:migrate`, `db:rollback`, `db:seed [-- --reset]`. */
import { askLine } from '../../scripts/prompt';
import { createSeed } from '../../src/modules/projects/domain/seed';
import { loadConfig, type Config } from '../config';
import { errorText } from '../log';
import { inspect, logProblems, LOG_RULES } from './check';
import { createDb } from './client';
import { connectionOptions } from './connect';
import { authorize, type Action } from './guard';
import { rollbackLast, runMigrations } from './migrate';
import { seedDatabase } from './seed';

const COMMANDS = ['check', 'migrate', 'rollback', 'seed'] as const;
type Command = (typeof COMMANDS)[number];

/** Cờ gõ sai không được bỏ qua: người gõ có thể tưởng lệnh đã hiểu. */
function parse(argv: string[]): { command: Command; reset: boolean } {
  const [command, ...flags] = argv;
  const known = COMMANDS.find((name) => name === command);
  const reset = known === 'seed' && flags.length === 1 && flags[0] === '--reset';
  if (!known || (flags.length > 0 && !reset)) {
    throw new Error('Cách dùng: db:check | db:migrate | db:rollback | db:seed [-- --reset]');
  }
  return { command: known, reset };
}

/** In khảo sát của một kết nối. Không in chuỗi kết nối, tên máy hay tên người dùng. */
async function check(config: Config, purpose: 'runtime' | 'migration') {
  const { url, options } = connectionOptions(config, purpose);
  const { sql, close } = createDb(url, options);
  console.log(`\n== Kết nối ${purpose === 'runtime' ? 'khi chạy' : 'migration'} (database ${config.target}) ==`);
  try {
    const report = await inspect(sql);
    console.log(`PostgreSQL ${report.version}${config.target === 'supabase' ? ', TLS đã xác minh' : ''}`);
    console.log(`Bảng: ${report.tables.join(', ') || '(chưa có)'}`);
    console.log(`Số mục: ${report.items ?? '(chưa có bảng)'}; số tài khoản: ${report.users ?? '(chưa có bảng)'}`);
    console.log(`Quyền của role API công khai: ${report.apiRoles.join(', ') || 'không có'}`);
    for (const { name } of LOG_RULES) console.log(`  ${name} = ${report.logs[name] ?? '(không có)'}`);
    const problems = logProblems(report.logs);
    console.log(problems.length ? `Log CHƯA ĐẠT:\n  ${problems.join('\n  ')}` : 'Log: đạt.');
  } finally {
    await close();
  }
}

async function main() {
  const { command, reset } = parse(process.argv.slice(2));
  const config = loadConfig(process.env);
  const action: Action = reset ? 'reset' : command;
  await authorize(config, action, askLine);

  if (command === 'check') {
    await check(config, 'migration');
    await check(config, 'runtime');
    return;
  }
  const { url, options } = connectionOptions(config, 'migration');
  const { db, sql, close } = createDb(url, options);
  try {
    if (command === 'migrate') {
      await runMigrations(db);
      console.log(`Đã chạy migration trên database ${config.target}.`);
    } else if (command === 'rollback') {
      const tag = await rollbackLast(sql);
      console.log(tag ? `Đã hoàn lại migration ${tag}.` : 'Không có migration nào để hoàn lại.');
    } else {
      const total = await seedDatabase(db, createSeed(), { reset });
      console.log(`Đã nạp ${total} mục vào database ${config.target}.`);
    }
  } finally {
    await close();
  }
}

main().catch((error: unknown) => {
  console.error(errorText(error));
  process.exitCode = 1;
});
