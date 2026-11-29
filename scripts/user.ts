/**
 * Quản trị tài khoản: `npm run user -- create` hoặc `npm run user -- reset-password`.
 * Mật khẩu chỉ nhập qua prompt ẩn; không nhận qua tham số hay biến môi trường.
 */
import { createInterface } from 'node:readline/promises';
import { createUser, resetPassword } from '../server/auth/users';
import { loadConfig } from '../server/config';
import { createDb } from '../server/db/client';
import { assertLocalTarget } from '../server/db/guard';
import { errorText } from '../server/log';
import { RuleError } from '../server/write/policy';
import { askHidden } from './prompt';

const [command, ...rest] = process.argv.slice(2);

async function askUsername(): Promise<string> {
  const reader = createInterface({ input: process.stdin, output: process.stdout });
  try {
    return await reader.question('Tên đăng nhập: ');
  } finally {
    reader.close();
  }
}

async function main() {
  if ((command !== 'create' && command !== 'reset-password') || rest.length > 0) {
    throw new RuleError('Cách dùng: npm run user -- create | reset-password');
  }
  const config = loadConfig(process.env);
  // Giai đoạn này chỉ ghi vào database local.
  assertLocalTarget(config);

  const username = await askUsername();
  const password = await askHidden('Mật khẩu (không hiện khi gõ): ');
  if ((await askHidden('Nhập lại mật khẩu: ')) !== password) throw new RuleError('Hai lần nhập không giống nhau.');

  const { db, close } = createDb(config.databaseUrl);
  try {
    await (command === 'create' ? createUser : resetPassword)(db, username, password);
    console.log(command === 'create' ? 'Đã tạo tài khoản.' : 'Đã đổi mật khẩu và đăng xuất mọi phiên.');
  } finally {
    await close();
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof RuleError ? error.message : errorText(error));
  process.exitCode = 1;
});
