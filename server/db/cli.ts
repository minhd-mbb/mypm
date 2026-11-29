/** Lệnh database: `npm run db:migrate`, `db:rollback`, `db:seed -- --reset`. */
import { createSeed } from '../../src/modules/projects/domain/seed';
import { loadConfig } from '../config';
import { errorText } from '../log';
import { createDb } from './client';
import { assertLocalTarget } from './guard';
import { rollbackLast, runMigrations } from './migrate';
import { seedDatabase } from './seed';

const [command, ...flags] = process.argv.slice(2);

async function main() {
  const config = loadConfig(process.env);
  assertLocalTarget(config);
  const { db, sql, close } = createDb(config.migrationUrl);
  try {
    if (command === 'migrate') {
      await runMigrations(db);
      console.log('Đã chạy migration.');
    } else if (command === 'rollback') {
      const tag = await rollbackLast(sql);
      console.log(tag ? `Đã hoàn lại migration ${tag}.` : 'Không có migration nào để hoàn lại.');
    } else if (command === 'seed') {
      const total = await seedDatabase(db, createSeed(), { reset: flags.includes('--reset') });
      console.log(`Đã nạp ${total} mục vào database ${config.target}.`);
    } else {
      throw new Error('Lệnh phải là migrate, rollback hoặc seed.');
    }
  } finally {
    await close();
  }
}

main().catch((error: unknown) => {
  console.error(errorText(error));
  process.exitCode = 1;
});
