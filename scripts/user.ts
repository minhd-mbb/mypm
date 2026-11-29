/**
 * Quản trị tài khoản: `npm run user -- create` hoặc `npm run user -- reset-password`.
 * Mật khẩu chỉ nhập qua prompt ẩn; không nhận qua tham số hay biến môi trường.
 */
import { createUser, resetPassword } from '../server/auth/users';
import { loadConfig } from '../server/config';
import { logProblems, readLogSettings } from '../server/db/check';
import { createDb } from '../server/db/client';
import { connectionOptions } from '../server/db/connect';
import { authorize } from '../server/db/guard';
import { errorText } from '../server/log';
import { RuleError } from '../server/write/policy';
import { askHidden, askLine } from './prompt';

const [command, ...rest] = process.argv.slice(2);

async function main() {
  if ((command !== 'create' && command !== 'reset-password') || rest.length > 0) {
    throw new RuleError('Cách dùng: npm run user -- create | reset-password');
  }
  const config = loadConfig(process.env);
  await authorize(config, 'user', askLine);

  const { url, options } = connectionOptions(config, 'runtime');
  const { db, sql, close } = createDb(url, options);
  try {
    // Trước khi mật khẩu thật đi tới database: log của đúng kết nối này không được ghi tham số.
    if (config.target === 'supabase') {
      const problems = logProblems(await readLogSettings(sql));
      if (problems.length > 0) {
        throw new RuleError(`Cấu hình log chưa đạt, chưa đặt mật khẩu:\n  ${problems.join('\n  ')}`);
      }
    }
    const username = await askLine('Tên đăng nhập: ');
    const password = await askHidden('Mật khẩu (không hiện khi gõ): ');
    if ((await askHidden('Nhập lại mật khẩu: ')) !== password) throw new RuleError('Hai lần nhập không giống nhau.');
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
